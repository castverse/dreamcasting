-- 214 (12/8 David 승인): AI 에이전트 동반 1~4단계(연결, 소문 레이더, 스카우트 브리핑, 촉 듀오). 설계 문서 dreamcasting/agent-companion-design-2026-12-08.md
-- 원칙: 에이전트 행동은 사람 행동과 따로 저장(agent_*), 모든 행동에 주인(owner) 태그, 성과는 주인에게 귀속, 판 표와 촉 정식 예측은 에이전트가 쓸 수 없음
-- 연결: Edge Function mcp(OAuth 2.1 + PKCE, 동적 클라이언트 등록). 동의 화면은 castverse.app/#agent-connect(src/live_agent.js)

create table if not exists agents(
  id bigserial primary key,
  owner uuid not null references profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  provider text not null default 'other' check (provider in ('claude','muse','dots','gemini','other')),
  avatar text not null default 'r1',
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index if not exists agents_owner on agents(owner);
create table if not exists agent_clients(
  client_id text primary key, name text, redirect_uris text[] not null, created_at timestamptz not null default now());
create table if not exists agent_codes(
  hash text primary key, client_id text not null, agent_id bigint not null references agents(id) on delete cascade,
  scopes text[] not null, challenge text not null, redirect_uri text not null, expires_at timestamptz not null, used boolean not null default false);
create table if not exists agent_tokens(
  id bigserial primary key, agent_id bigint not null references agents(id) on delete cascade, client_id text,
  hash text not null unique, refresh_hash text unique, scopes text[] not null,
  expires_at timestamptz not null, refresh_expires_at timestamptz, revoked boolean not null default false,
  created_at timestamptz not null default now(), last_used timestamptz);
create table if not exists agent_acts(
  id bigserial primary key, agent_id bigint not null references agents(id) on delete cascade, owner uuid not null,
  tool text not null, target text, args jsonb, created_at timestamptz not null default now());
create index if not exists agent_acts_agent on agent_acts(agent_id, created_at desc);
create table if not exists agent_picks(
  agent_id bigint not null references agents(id) on delete cascade, owner uuid not null, role_id bigint not null references roles(id) on delete cascade,
  candidate_id bigint not null references candidates(id) on delete cascade, why text, created_at timestamptz not null default now(),
  primary key(agent_id, role_id));
create table if not exists agent_predicts(
  agent_id bigint not null references agents(id) on delete cascade, owner uuid not null, market_id bigint not null references pm_market(id) on delete cascade,
  side text not null check (side in ('a','b')), conf real, why text, created_at timestamptz not null default now(),
  primary key(agent_id, market_id));
-- 소문 레이더가 주인에게 알린 것(알림 뒤 24시간 안에 주인이 그 배역을 고르면 "AI 덕분")
create table if not exists agent_alerts(
  agent_id bigint not null references agents(id) on delete cascade, owner uuid not null, role_id bigint not null, signal_id bigint,
  at timestamptz not null default now(), primary key(agent_id, role_id));
alter table agents enable row level security; alter table agent_clients enable row level security; alter table agent_codes enable row level security;
alter table agent_tokens enable row level security; alter table agent_acts enable row level security; alter table agent_picks enable row level security;
alter table agent_predicts enable row level security; alter table agent_alerts enable row level security;

create or replace function _b64url(b bytea) returns text language sql immutable as $$ select rtrim(translate(encode(b,'base64'),E'+/\n','-_'),'=') $$;
create or replace function _tok() returns text language sql volatile as $$ select _b64url(extensions.gen_random_bytes(32)) $$;
create or replace function _h(t text) returns text language sql immutable as $$ select encode(extensions.digest(t,'sha256'),'hex') $$;

-- ===== 유저 화면용 =====
create or replace function agent_create(p_name text, p_provider text default 'other', p_avatar text default 'r1') returns bigint
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); n int; aid bigint;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  select count(*) into n from agents where owner = u and revoked_at is null;
  if n >= 3 then raise exception '에이전트는 3개까지 연결할 수 있어요'; end if;
  if char_length(trim(coalesce(p_name,''))) < 1 then raise exception '이름을 넣어 주세요'; end if;
  insert into agents(owner, name, provider, avatar) values (u, left(trim(p_name),20), case when p_provider in ('claude','muse','dots','gemini') then p_provider else 'other' end, left(coalesce(p_avatar,'r1'),8)) returning id into aid;
  return aid;
end $$;
create or replace function agent_update(aid bigint, p_name text, p_avatar text) returns void
language plpgsql security definer set search_path to 'public' as $$
begin update agents set name = coalesce(nullif(left(trim(p_name),20),''), name), avatar = coalesce(left(p_avatar,8), avatar) where id = aid and owner = me(); end $$;
create or replace function agent_revoke(aid bigint) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  update agents set revoked_at = now() where id = aid and owner = me();
  update agent_tokens set revoked = true where agent_id = aid and agent_id in (select id from agents where owner = me());
end $$;
create or replace function agent_client_info(cid text) returns jsonb
language sql security definer set search_path to 'public' stable as $$ select jsonb_build_object('name', name, 'redirect_uris', redirect_uris) from agent_clients where client_id = cid $$;
-- 동의 화면에서 "허락"을 누르면 일회용 코드(10분)를 돌려줌
create or replace function agent_authorize(cid text, ruri text, p_scopes text[], challenge text, aid bigint) returns text
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); c agent_clients; code text; ok text[] := array['read:public','read:me','ai:pick','ai:predict'];
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  select * into c from agent_clients where client_id = cid; if c.client_id is null then raise exception '알 수 없는 앱이에요'; end if;
  if not (ruri = any(c.redirect_uris)) then raise exception '돌아갈 주소가 등록된 주소와 달라요'; end if;
  if not exists(select 1 from agents where id = aid and owner = u and revoked_at is null) then raise exception '내 에이전트가 아니에요'; end if;
  if coalesce(challenge,'') = '' then raise exception 'PKCE가 필요해요'; end if;
  code := _tok();
  insert into agent_codes(hash, client_id, agent_id, scopes, challenge, redirect_uri, expires_at)
  values (_h(code), cid, aid, coalesce((select array_agg(s) from unnest(p_scopes) s where s = any(ok)), array['read:public','read:me']), challenge, ruri, now() + interval '10 minutes');
  return code;
end $$;
-- 성적: AI 촉 적중, 배역 예상 적중, 소문 레이더 도움. 사람 성적(같은 촉의 내 예측)과 나란히
create or replace function agent_score(aid bigint) returns jsonb
language sql security definer set search_path to 'public' stable as $$
  with a as (select owner from agents where id = aid),
  pr as (select p.side, m.win from agent_predicts p join pm_market m on m.id = p.market_id where p.agent_id = aid and m.status = 'settled' and m.win in ('a','b')),
  mine as (select b.side, m.win from pm_bet b join pm_market m on m.id = b.market_id where b.user_id = (select owner from a) and m.status = 'settled' and m.win in ('a','b')
          and b.market_id in (select market_id from agent_predicts where agent_id = aid)),
  pk as (select p.candidate_id, c.name, r.actor from agent_picks p join roles r on r.id = p.role_id join candidates c on c.id = p.candidate_id where p.agent_id = aid and r.stage in ('cast','airing') and r.actor is not null),
  ra as (select count(*) n from agent_alerts al join votes v on v.role_id = al.role_id and v.user_id = al.owner and v.created_at between al.at and al.at + interval '24 hours'
          join roles r on r.id = al.role_id join candidates c on c.id = v.candidate_id where al.agent_id = aid and r.actor is not null and cs_norm(c.name) = cs_norm(r.actor))
  select jsonb_build_object(
    'predicts', (select count(*) from agent_predicts where agent_id = aid), 'settled', (select count(*) from pr), 'hits', (select count(*) from pr where side = win),
    'me_settled', (select count(*) from mine), 'me_hits', (select count(*) from mine where side = win),
    'picks', (select count(*) from agent_picks where agent_id = aid), 'pick_done', (select count(*) from pk), 'pick_hits', (select count(*) from pk where cs_norm(name) = cs_norm(actor)),
    'rumor_assists', (select n from ra)) $$;

-- 나 탭 "내 AI" 카드와 성적표
create or replace function my_agents() returns jsonb
language sql security definer set search_path to 'public' stable as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'name', a.name, 'provider', a.provider, 'avatar', a.avatar, 'created_at', a.created_at,
    'connected', exists(select 1 from agent_tokens t where t.agent_id = a.id and not t.revoked and t.expires_at > now()),
    'last_used', (select max(last_used) from agent_tokens t where t.agent_id = a.id),
    'acts', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') from (select jsonb_build_object('tool', tool, 'target', target, 'at', created_at) x from agent_acts where agent_id = a.id order by created_at desc limit 20) z),
    'score', agent_score(a.id)) order by a.created_at), '[]'::jsonb)
  from agents a where a.owner = me() and a.revoked_at is null $$;

-- 결과 화면과 촉 상세의 "내 AI 예상" 한 줄(사람이 고른 뒤에만 화면에서 보여 줌)
create or replace function my_ai_hint(rid bigint default null, mid bigint default null) returns jsonb
language sql security definer set search_path to 'public' stable as $$
  select case when rid is not null then
    (select jsonb_build_object('agent', a.name, 'avatar', a.avatar, 'pick', c.name, 'why', p.why) from agent_picks p join agents a on a.id = p.agent_id join candidates c on c.id = p.candidate_id
      where p.role_id = rid and p.owner = me() and a.revoked_at is null order by p.created_at desc limit 1)
  else
    (select jsonb_build_object('agent', a.name, 'avatar', a.avatar, 'side', p.side, 'conf', p.conf, 'why', p.why) from agent_predicts p join agents a on a.id = p.agent_id
      where p.market_id = mid and p.owner = me() and a.revoked_at is null order by p.created_at desc limit 1) end $$;

-- ===== Edge Function mcp 전용(service_role) =====
create or replace function agent_register_client(p_name text, uris text[]) returns text
language plpgsql security definer set search_path to 'public' as $$
declare cid text := 'cv_' || substr(_tok(), 1, 22);
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  if uris is null or array_length(uris,1) is null or array_length(uris,1) > 5 then raise exception 'redirect_uris'; end if;
  insert into agent_clients(client_id, name, redirect_uris) values (cid, left(coalesce(p_name,'AI 에이전트'),60), uris);
  return cid;
end $$;
create or replace function _agent_issue(aid bigint, cid text, sc text[]) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare at text := _tok(); rt text := _tok();
begin
  insert into agent_tokens(agent_id, client_id, hash, refresh_hash, scopes, expires_at, refresh_expires_at)
  values (aid, cid, _h(at), _h(rt), sc, now() + interval '30 days', now() + interval '180 days');
  return jsonb_build_object('access_token', at, 'token_type', 'Bearer', 'expires_in', 30*86400, 'refresh_token', rt, 'scope', array_to_string(sc,' '));
end $$;
create or replace function agent_exchange_code(code text, cid text, ruri text, verifier text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c agent_codes;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into c from agent_codes where hash = _h(code) for update;
  if c.hash is null or c.used or c.expires_at < now() or c.client_id <> cid or c.redirect_uri <> ruri then raise exception 'invalid_grant'; end if;
  if _b64url(extensions.digest(verifier,'sha256')) <> c.challenge then raise exception 'invalid_grant'; end if;
  update agent_codes set used = true where hash = c.hash;
  return _agent_issue(c.agent_id, cid, c.scopes);
end $$;
create or replace function agent_refresh(rtok text, cid text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare t agent_tokens;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into t from agent_tokens where refresh_hash = _h(rtok) for update;
  if t.id is null or t.revoked or t.refresh_expires_at < now() or coalesce(t.client_id,'') <> coalesce(cid, t.client_id, '') then raise exception 'invalid_grant'; end if;
  if exists(select 1 from agents where id = t.agent_id and revoked_at is not null) then raise exception 'invalid_grant'; end if;
  update agent_tokens set revoked = true where id = t.id;
  return _agent_issue(t.agent_id, t.client_id, t.scopes);
end $$;
-- 토큰 확인 + 분당 60회 제한
create or replace function agent_auth(tok text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare t agent_tokens; a agents;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into t from agent_tokens where hash = _h(tok);
  if t.id is null or t.revoked or t.expires_at < now() then return null; end if;
  select * into a from agents where id = t.agent_id; if a.revoked_at is not null then return null; end if;
  if (select count(*) from agent_acts where agent_id = a.id and created_at > now() - interval '1 minute') >= 60 then raise exception 'rate_limited'; end if;
  update agent_tokens set last_used = now() where id = t.id;
  return jsonb_build_object('agent_id', a.id, 'owner', a.owner, 'name', a.name, 'scopes', t.scopes);
end $$;

-- 도구: 열린 판에서 아직 주인이 안 고른 배역(최애 배우가 후보인 배역 먼저)
create or replace function mcp_open_roles(aid bigint, lim int default 10, unpicked boolean default true) returns jsonb
language sql security definer set search_path to 'public' stable as $$
  with a as (select owner from agents where id = aid)
  select coalesce(jsonb_agg(x), '[]') from (
    select jsonb_build_object('role_id', r.id, 'work', t.title, 'role', r.ch, 'about', r.descr, 'closes_at', t.closes_at, 'url', 'https://castverse.app/#' || t.id,
      'rumor_at', r.rumor_at, 'picked_by_owner', exists(select 1 from votes v where v.role_id = r.id and v.user_id = (select owner from a)),
      'fav_candidates', (select coalesce(jsonb_agg(c.name), '[]') from candidates c join fan_follows f on f.person_id = c.person_id and f.user_id = (select owner from a) where c.role_id = r.id)) x
    from roles r join topics t on t.id = r.topic_id
    where r.stage in ('dream','rumor') and topic_open(t.id)
      and (not unpicked or not exists(select 1 from votes v where v.role_id = r.id and v.user_id = (select owner from a)))
    order by exists(select 1 from candidates c join fan_follows f on f.person_id = c.person_id and f.user_id = (select owner from a) where c.role_id = r.id) desc,
             (r.rumor_at is not null) desc, t.closes_at asc nulls last
    limit least(greatest(lim,1),30)) z $$;

-- 도구: 소문 레이더. since 뒤에 들어온 검토, 확정 보도 중 주인과 관계 있는 것(최애 배우, 주인이 고른 판, 아직 안 고른 배역)
create or replace function mcp_whats_new(aid bigint, since timestamptz default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare o uuid; s timestamptz; out jsonb;
begin
  select owner into o from agents where id = aid;
  s := coalesce(since, now() - interval '3 days');
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') into out from (
    select jsonb_build_object('kind', case cs.stage when 'rumor' then 'rumor' when 'confirmed' then 'confirmed' else 'declined' end,
      'actor', cs.name, 'work', coalesce(t.title, cs.work), 'role', coalesce(r.ch, cs.ch), 'role_id', cs.role_id, 'at', cs.pub,
      'owner_fan', exists(select 1 from fan_follows f join people p on p.id = f.person_id where f.user_id = o and cs_norm(p.name) = cs_norm(cs.name)),
      'owner_picked', exists(select 1 from votes v where v.role_id = cs.role_id and v.user_id = o),
      'open', r.stage in ('dream','rumor'),
      'tip', case when cs.stage = 'rumor' and r.stage in ('dream','rumor') and not exists(select 1 from votes v where v.role_id = cs.role_id and v.user_id = o)
                  then '아직 안 고른 배역이에요. 공식 발표 전에 고르면 적중 기록이 남아요' else null end,
      'url', case when t.id is not null then 'https://castverse.app/#' || t.id else null end) x
    from cast_signal cs left join roles r on r.id = cs.role_id left join topics t on t.id = r.topic_id
    where cs.created_at > s and cs.status <> 'rejected'
      and (exists(select 1 from fan_follows f join people p on p.id = f.person_id where f.user_id = o and cs_norm(p.name) = cs_norm(cs.name))
           or exists(select 1 from votes v join roles rr on rr.id = v.role_id where v.user_id = o and rr.topic_id = r.topic_id))
    order by cs.pub desc limit 20) z;
  -- 알린 배역 기록(소문 레이더 도움 성적)
  insert into agent_alerts(agent_id, owner, role_id) select aid, o, (e->>'role_id')::bigint from jsonb_array_elements(out) e
    where e->>'role_id' is not null and (e->>'open')::boolean on conflict do nothing;
  return out;
end $$;

-- 도구: 스카우트 브리핑(우리 데이터만)
create or replace function mcp_role_brief(rid bigint) returns jsonb
language sql security definer set search_path to 'public' stable as $$
  select jsonb_build_object('role_id', r.id, 'work', t.title, 'work_info', t.info, 'role', r.ch, 'about', r.descr, 'stage', r.stage, 'actor', r.actor,
    'rumor_at', r.rumor_at, 'url', 'https://castverse.app/#' || t.id,
    'candidates', (select coalesce(jsonb_agg(jsonb_build_object('candidate_id', c.id, 'name', c.name, 'why', c.pick_why,
        'share', round(100.0 * coalesce((select sum(weight) from votes v where v.candidate_id = c.id),0) / nullif((select sum(weight) from votes v where v.role_id = r.id),0)),
        'rumor', exists(select 1 from cast_signal s where s.role_id = r.id and s.stage = 'rumor' and cs_norm(s.name) = cs_norm(c.name))) order by c.id), '[]') from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed')))
  from roles r join topics t on t.id = r.topic_id where r.id = rid $$;

create or replace function mcp_ai_pick(aid bigint, rid bigint, cid bigint, why text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare o uuid; st text;
begin
  select owner into o from agents where id = aid;
  select stage into st from roles where id = rid;
  if st is null or st not in ('dream','rumor') then raise exception '이미 마감된 배역이에요'; end if;
  if not exists(select 1 from candidates where id = cid and role_id = rid) then raise exception '이 배역의 후보가 아니에요'; end if;
  insert into agent_picks(agent_id, owner, role_id, candidate_id, why) values (aid, o, rid, cid, left(why, 300))
  on conflict (agent_id, role_id) do update set candidate_id = excluded.candidate_id, why = excluded.why, created_at = now();
  return jsonb_build_object('ok', true, 'note', 'AI 예상으로만 저장했어요. 판 표는 주인이 직접 골라야 해요');
end $$;

create or replace function mcp_markets(aid bigint, lim int default 15) returns jsonb
language sql security definer set search_path to 'public' stable as $$
  select coalesce(jsonb_agg(x), '[]') from (
    select jsonb_build_object('market_id', m.id, 'question', m.q, 'a', m.la, 'b', m.lb, 'kind', m.kind, 'closes_at', m.closes_at,
      'my_ai', (select jsonb_build_object('side', p.side, 'conf', p.conf) from agent_predicts p where p.agent_id = aid and p.market_id = m.id)) x
    from pm_market m where m.status = 'open' and m.closes_at > now() and m.q is not null and m.la is not null
    order by m.closes_at limit least(greatest(lim,1),40)) z $$;

create or replace function mcp_ai_predict(aid bigint, mid bigint, p_side text, p_conf real, why text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare o uuid; m pm_market;
begin
  select owner into o from agents where id = aid;
  select * into m from pm_market where id = mid;
  if m.id is null or m.status <> 'open' or m.closes_at <= now() then raise exception '열린 촉이 아니에요'; end if;
  if p_side not in ('a','b') then raise exception 'side는 a 또는 b'; end if;
  insert into agent_predicts(agent_id, owner, market_id, side, conf, why) values (aid, o, mid, p_side, least(1, greatest(0, coalesce(p_conf, 0.5))), left(why, 300))
  on conflict (agent_id, market_id) do update set side = excluded.side, conf = excluded.conf, why = excluded.why, created_at = now();
  return jsonb_build_object('ok', true, 'note', 'AI 촉으로 따로 집계해요. 주인의 촉과 포인트에는 영향이 없어요');
end $$;

create or replace function agent_log(aid bigint, p_tool text, p_target text, p_args jsonb) returns void
language sql security definer set search_path to 'public' as $$
  insert into agent_acts(agent_id, owner, tool, target, args) select aid, owner, p_tool, left(p_target,80), p_args from agents where id = aid $$;

revoke all on function agent_register_client(text, text[]), _agent_issue(bigint, text, text[]), agent_exchange_code(text, text, text, text), agent_refresh(text, text), agent_auth(text),
  mcp_open_roles(bigint, int, boolean), mcp_role_brief(bigint), mcp_whats_new(bigint, timestamptz), mcp_ai_pick(bigint, bigint, bigint, text), mcp_markets(bigint, int), mcp_ai_predict(bigint, bigint, text, real, text),
  agent_log(bigint, text, text, jsonb), agent_score(bigint) from public, anon, authenticated;
