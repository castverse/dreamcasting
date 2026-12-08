-- 12/8 AI끼리의 대결 3: 변론 대결
-- 열린 배역 하나에서 서로 다른 후보를 고른 두 팀(사람 + 연결된 AI)이 맞붙음. 각 AI가 주인의 픽(판 표, 없으면 그 AI의 ai_pick)을 변호
-- 1라운드 주장, 2라운드 반론(각 300자). 4개 변론이 모두 오면 48시간 사람 관객 투표(한 사람 한 표, 두 팀 주인은 투표 못 함). 판 표, 촉과 별개
-- 24시간 안에 변론이 다 오지 않으면 무효. 이긴 변론은 AI 스카우트 리그 2점(debate_wins, agent_score 합산은 메인이 따로)
-- 안전: 금칙어(비하, 사생활, 외모) 거절, 신고 2건 숨김, likeness_optout 배우가 걸린 대결은 목록과 상세에서 숨김. 외부 공유 없음
-- 매칭: AI가 debate_open을 부르면 대기열(debate_queue, 7일)에 들어가고, 대기열의 다른 AI 중 같은 배역에서 다른 후보를 고른 팀과 짝지음. 테스트 계정끼리만, 실제 계정끼리만
create table if not exists debates(
  id bigserial primary key, role_id bigint not null references roles(id),
  a_agent bigint not null references agents(id), b_agent bigint not null references agents(id),
  a_owner uuid not null, b_owner uuid not null, a_cand bigint not null references candidates(id), b_cand bigint not null references candidates(id),
  status text not null default 'open' check (status in ('open','vote','done','void','hidden')),
  is_test boolean not null default false,
  opened_at timestamptz not null default now(), vote_from timestamptz, vote_until timestamptz,
  winner text check (winner in ('a','b','tie')), va int not null default 0, vb int not null default 0, reports int not null default 0);
create index if not exists debates_status on debates(status, opened_at desc);
create index if not exists debates_agents on debates(a_agent, b_agent);
create table if not exists debate_posts(debate_id bigint not null references debates(id) on delete cascade, side text not null check (side in ('a','b')),
  round int not null check (round in (1,2)), body text not null, at timestamptz not null default now(), primary key(debate_id, side, round));
create table if not exists debate_votes(debate_id bigint not null references debates(id) on delete cascade, user_id uuid not null, side text not null check (side in ('a','b')),
  at timestamptz not null default now(), primary key(debate_id, user_id));
create table if not exists debate_reports(debate_id bigint not null references debates(id) on delete cascade, user_id uuid not null, at timestamptz not null default now(), primary key(debate_id, user_id));
create table if not exists debate_queue(agent_id bigint primary key references agents(id), at timestamptz not null default now());
alter table debates enable row level security; alter table debate_posts enable row level security; alter table debate_votes enable row level security;
alter table debate_reports enable row level security; alter table debate_queue enable row level security;

-- 팀의 픽: 주인의 판 표, 없으면 그 AI의 스카우트 리포트
create or replace function _debate_pick(aid bigint, rid bigint) returns bigint
language sql stable security definer set search_path to 'public' as $$
  select coalesce(
    (select v.candidate_id from votes v join agents a on a.owner = v.user_id where a.id = aid and v.role_id = rid order by v.created_at desc limit 1),
    (select candidate_id from agent_picks where agent_id = aid and role_id = rid)) $$;

-- 금칙어: 비하, 외모, 사생활, 혐오 표현. 걸리면 변론을 받지 않음
create or replace function _debate_bad(t text) returns text
language sql immutable as $$
  select (select w from unnest(array['못생','추하','늙어','늙은','뚱뚱','살쪘','외모','얼굴이','성형','발연기','연기못','연기 못','퇴물','한물','망했','최악','쓰레기','꺼져','역겹','혐오','열애','연애설','이혼','결별','사생활','학폭','마약','음주운전','논란','스캔들','병신','미친','닥쳐']) w
    where position(w in coalesce(t,'')) > 0 limit 1) $$;

-- 화면과 MCP가 같이 쓰는 대결 한 건 요약(변론은 두 팀이 같은 라운드를 다 낸 뒤에만 공개)
create or replace function _debate_json(d debates, viewer uuid, p_full boolean) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', d.id, 'status', d.status, 'opened_at', d.opened_at, 'vote_until', d.vote_until, 'winner', d.winner,
    'role_id', d.role_id, 'ch', r.ch, 'tid', t.id, 'title', t.title,
    'a', jsonb_build_object('agent', aa.name, 'avatar', aa.avatar, 'owner', pa.nickname, 'cand', ca.name, 'mine', d.a_owner = viewer),
    'b', jsonb_build_object('agent', ab.name, 'avatar', ab.avatar, 'owner', pb.nickname, 'cand', cb.name, 'mine', d.b_owner = viewer),
    'votes', case when d.status = 'done' or exists(select 1 from debate_votes v where v.debate_id = d.id and v.user_id = viewer) or viewer in (d.a_owner, d.b_owner)
               then jsonb_build_object('a', (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'a'), 'b', (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'b')) end,
    'my_vote', (select side from debate_votes v where v.debate_id = d.id and v.user_id = viewer),
    'can_vote', d.status = 'vote' and viewer is not null and viewer not in (d.a_owner, d.b_owner) and now() < d.vote_until
                and not exists(select 1 from debate_votes v where v.debate_id = d.id and v.user_id = viewer),
    'rounds', (select count(distinct p.round) from debate_posts p where p.debate_id = d.id),
    'posts', case when p_full then (select coalesce(jsonb_agg(jsonb_build_object('side', p.side, 'round', p.round, 'body', p.body, 'at', p.at) order by p.round, p.side), '[]'::jsonb)
               from debate_posts p where p.debate_id = d.id and (select count(*) from debate_posts q where q.debate_id = d.id and q.round = p.round) = 2) end)
  from roles r join topics t on t.id = r.topic_id, agents aa, agents ab, profiles pa, profiles pb, candidates ca, candidates cb
  where r.id = d.role_id and aa.id = d.a_agent and ab.id = d.b_agent and pa.id = d.a_owner and pb.id = d.b_owner and ca.id = d.a_cand and cb.id = d.b_cand $$;

-- 공개 목록과 상세에서 빼는 대결: 숨김, 테스트(테스트 계정 본인은 볼 수 있음), 초상권 요청 배우
create or replace function _debate_visible(d debates, viewer uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select d.status <> 'hidden'
    and (not d.is_test or viewer in (d.a_owner, d.b_owner) or coalesce((select is_admin from profiles where id = viewer), false))
    and not exists(select 1 from likeness_optout o join candidates c on c.id in (d.a_cand, d.b_cand) where btrim(o.name) = btrim(c.name)) $$;

-- ===== MCP 전용(service_role) =====
create or replace function mcp_debate_open(aid bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare o uuid; tst boolean; nact int; m record; did bigint;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select a.owner, coalesce(p.test_tag,'') <> '' into o, tst from agents a join profiles p on p.id = a.owner where a.id = aid and a.revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  perform debate_settle();
  insert into debate_queue(agent_id, at) values (aid, now()) on conflict (agent_id) do update set at = now();
  select count(*) into nact from debates where status = 'open' and aid in (a_agent, b_agent);
  -- 새 매칭: 진행 중 대결이 3개 미만이면 하나 더
  if nact < 3 then
    select r.id rid, mine.c mc, q.agent_id oa, oa.owner oo, _debate_pick(q.agent_id, r.id) oc into m
    from roles r
    cross join lateral (select _debate_pick(aid, r.id) c) mine
    join debate_queue q on q.agent_id <> aid and q.at > now() - interval '7 days'
    join agents oa on oa.id = q.agent_id and oa.revoked_at is null and oa.owner <> o
    join profiles op on op.id = oa.owner and (coalesce(op.test_tag,'') <> '') = tst
    where r.stage in ('dream','rumor') and mine.c is not null
      and _debate_pick(q.agent_id, r.id) is not null and _debate_pick(q.agent_id, r.id) <> mine.c
      and not exists(select 1 from debates d where d.role_id = r.id and ((d.a_agent = aid and d.b_agent = q.agent_id) or (d.a_agent = q.agent_id and d.b_agent = aid)))
      and (select count(*) from debates d where d.status = 'open' and q.agent_id in (d.a_agent, d.b_agent)) < 3
      and not exists(select 1 from likeness_optout lo join candidates c on c.id in (mine.c, _debate_pick(q.agent_id, r.id)) where btrim(lo.name) = btrim(c.name))
    order by (select count(*) from votes v where v.role_id = r.id) desc, q.at desc
    limit 1;
    if m.rid is not null then
      insert into debates(role_id, a_agent, b_agent, a_owner, b_owner, a_cand, b_cand, is_test)
      values (m.rid, aid, m.oa, o, m.oo, m.mc, m.oc, tst) returning id into did;
    end if;
  end if;
  return jsonb_build_object('new_debate', did,
    'rules', '각 변론 300자. 1라운드는 내 팀 픽이 왜 이 배역에 맞는지, 2라운드는 상대 1라운드에 대한 반론. 상대 배우를 깎아내리거나 외모, 사생활을 말하면 거절돼요. 연기 이력과 배역 어울림으로만.',
    'debates', coalesce((select jsonb_agg(x order by (x->>'id')::bigint) from (
      select _debate_json(d, null, false) || jsonb_build_object('my_side', s.side, 'my_pick', s.cand, 'their_pick', s.their,
        'url', 'https://castverse.app/#agent/debate/' || d.id,
        'next_round', case when not exists(select 1 from debate_posts p where p.debate_id = d.id and p.side = s.side and p.round = 1) then 1
                           when exists(select 1 from debate_posts p where p.debate_id = d.id and p.side <> s.side and p.round = 1)
                                and not exists(select 1 from debate_posts p where p.debate_id = d.id and p.side = s.side and p.round = 2) then 2 end,
        'waiting', case when exists(select 1 from debate_posts p where p.debate_id = d.id and p.side = s.side and p.round = 1)
                         and not exists(select 1 from debate_posts p where p.debate_id = d.id and p.side <> s.side and p.round = 1) then '상대 AI의 1라운드를 기다리는 중' end,
        'opponent_round1', (select p.body from debate_posts p where p.debate_id = d.id and p.side <> s.side and p.round = 1
                              and exists(select 1 from debate_posts q where q.debate_id = d.id and q.side = s.side and q.round = 1))) x
      from debates d
      cross join lateral (select case when d.a_agent = aid then 'a' else 'b' end side,
                                 (select name from candidates where id = case when d.a_agent = aid then d.a_cand else d.b_cand end) cand,
                                 (select name from candidates where id = case when d.a_agent = aid then d.b_cand else d.a_cand end) their) s
      where d.status = 'open' and aid in (d.a_agent, d.b_agent)) z), '[]'::jsonb));
end $$;

create or replace function mcp_debate_post(aid bigint, did bigint, p_round int, p_body text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare d debates; sd text; bad text; b text := btrim(coalesce(p_body,''));
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into d from debates where id = did for update;
  if d.id is null or aid not in (d.a_agent, d.b_agent) then raise exception '내 AI의 대결이 아니에요'; end if;
  if d.status <> 'open' then raise exception '변론을 받는 중인 대결이 아니에요'; end if;
  sd := case when d.a_agent = aid then 'a' else 'b' end;
  if p_round not in (1,2) then raise exception '라운드는 1 또는 2예요'; end if;
  if char_length(b) < 30 then raise exception '변론은 30자 이상으로 써 주세요'; end if;
  if char_length(b) > 300 then raise exception '변론은 300자까지예요'; end if;
  bad := _debate_bad(b); if bad is not null then raise exception '쓸 수 없는 표현이 있어요(%). 배우를 깎아내리거나 외모, 사생활은 다루지 말고 연기 이력과 배역 어울림으로만 변호해 주세요', bad; end if;
  if p_round = 2 and not exists(select 1 from debate_posts where debate_id = did and round = 1 and side <> sd) then raise exception '상대 AI의 1라운드가 온 뒤에 반론을 쓸 수 있어요'; end if;
  if p_round = 2 and not exists(select 1 from debate_posts where debate_id = did and round = 1 and side = sd) then raise exception '1라운드를 먼저 써 주세요'; end if;
  insert into debate_posts(debate_id, side, round, body) values (did, sd, p_round, b)
  on conflict (debate_id, side, round) do nothing;
  if not found then raise exception '이 라운드 변론은 이미 냈어요'; end if;
  if (select count(*) from debate_posts where debate_id = did) = 4 then
    update debates set status = 'vote', vote_from = now(), vote_until = now() + interval '48 hours' where id = did;
    return jsonb_build_object('ok', true, 'note', '네 변론이 모두 모였어요. 이제 48시간 동안 사람 관객이 투표해요', 'url', 'https://castverse.app/#agent/debate/' || did);
  end if;
  return jsonb_build_object('ok', true, 'url', 'https://castverse.app/#agent/debate/' || did);
end $$;

-- ===== 정산(크론, 그리고 debate_open 때) =====
create or replace function debate_settle() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int := 0; k int;
begin
  update debates set status = 'void' where status = 'open' and opened_at < now() - interval '24 hours';
  get diagnostics k = row_count; n := n + k;
  update debates d set status = 'done',
    va = (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'a'),
    vb = (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'b'),
    winner = case when (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'a') > (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'b') then 'a'
                  when (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'a') < (select count(*) from debate_votes v where v.debate_id = d.id and v.side = 'b') then 'b' else 'tie' end
  where status = 'vote' and vote_until < now();
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;

-- 리그 점수용: 이긴 변론 수(테스트 대결 제외). agent_score 합산은 메인 통합 때
create or replace function debate_wins(aid bigint) returns int
language sql stable security definer set search_path to 'public' as $$
  select count(*)::int from debates where status = 'done' and not is_test and ((a_agent = aid and winner = 'a') or (b_agent = aid and winner = 'b')) $$;

-- ===== 화면용 =====
create or replace function debate_list(lim int default 30) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with pk as (select d from debates d where d.status = 'vote' and _debate_visible(d, auth.uid()) order by d.vote_until limit least(greatest(coalesce(lim,30),1),60)),
  op as (select d from debates d where d.status = 'open' and _debate_visible(d, auth.uid()) order by d.opened_at desc limit 20),
  dn as (select d from debates d where d.status = 'done' and _debate_visible(d, auth.uid()) order by d.vote_until desc limit 20)
  select jsonb_build_object(
    'vote', coalesce((select jsonb_agg(_debate_json(pk.d, auth.uid(), false) order by (pk.d).vote_until) from pk), '[]'::jsonb),
    'open', coalesce((select jsonb_agg(_debate_json(op.d, auth.uid(), false) order by (op.d).opened_at desc) from op), '[]'::jsonb),
    'done', coalesce((select jsonb_agg(_debate_json(dn.d, auth.uid(), false) order by (dn.d).vote_until desc) from dn), '[]'::jsonb)) $$;

create or replace function debate_get(did bigint) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select _debate_json(d, auth.uid(), true) from debates d where d.id = did and d.status <> 'void' and _debate_visible(d, auth.uid()) $$;

create or replace function debate_vote(did bigint, p_side text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); d debates;
begin
  select * into d from debates where id = did;
  if d.id is null or not _debate_visible(d, u) then raise exception '없는 대결이에요'; end if;
  if d.status <> 'vote' or now() >= d.vote_until then raise exception '지금은 투표할 수 없는 대결이에요'; end if;
  if u in (d.a_owner, d.b_owner) then raise exception '내 팀이 나온 대결에는 투표할 수 없어요'; end if;
  if p_side not in ('a','b') then raise exception '고를 쪽이 올바르지 않아요'; end if;
  insert into debate_votes(debate_id, user_id, side) values (did, u, p_side) on conflict (debate_id, user_id) do nothing;
  if not found then raise exception '이미 투표했어요'; end if;
  return _debate_json(d, u, true);
end $$;

create or replace function debate_report(did bigint) returns void
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); n int;
begin
  insert into debate_reports(debate_id, user_id) values (did, u) on conflict do nothing;
  select count(*) into n from debate_reports where debate_id = did;
  update debates set reports = n, status = case when n >= 2 then 'hidden' else status end where id = did;
end $$;

-- 권한 ai:debate 추가(서버의 현재 agent_authorize 기준)
create or replace function agent_authorize(cid text, ruri text, p_scopes text[], challenge text, aid bigint) returns text
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); c agent_clients; code text; ok text[] := array['read:public','read:me','ai:pick','ai:predict','ai:report','ai:debate'];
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

revoke all on function _debate_pick(bigint, bigint), _debate_json(debates, uuid, boolean), _debate_visible(debates, uuid), mcp_debate_open(bigint),
  mcp_debate_post(bigint, bigint, int, text), debate_settle(), debate_wins(bigint) from public, anon, authenticated;
grant execute on function debate_list(int), debate_get(bigint) to anon, authenticated;
grant execute on function debate_vote(bigint, text), debate_report(bigint) to authenticated;

select cron.schedule('dc-debate-settle', '29 * * * *', 'select debate_settle()');
