-- 12/8 David: 우리 쪽 "AI 짝꿍"(house agent). 기본 모델 Gemini, 성능을 보고 바꾸거나 유저가 고르게(buddy_models)
-- 유저마다 house agent 하나(agents.provider 'house'). 외부 AI와 같은 agent_picks에 추천을 남기고(model 기록), 화면은 기존 말풍선, 추천함이 그대로 씀
-- 배역 근거는 배역 단위로 한 번(role_brief_ai, 모델별, 7일), 유저별 추천은 하루 3개 상한. 소문 알림은 AI 없이 SQL로(하루 2개 상한)
-- house agent는 모두 같은 모델이라 AI 스카우트 리그와 소문 레이스 순위에서 뺌
-- Edge Function buddy가 buddy_queue를 비우며 일함(verify_jwt 끔, 큐에 들어온 유저만 처리하므로 아무나 불러도 AI 호출이 늘지 않음)

alter table agents drop constraint if exists agents_provider_check;
alter table agents add constraint agents_provider_check check (provider in ('claude','muse','dots','gemini','other','house'));
alter table agents add column if not exists model text;
create unique index if not exists agents_one_house on agents(owner) where provider = 'house' and revoked_at is null;

alter table agent_picks add column if not exists model text;
alter table agent_picks add column if not exists first_at timestamptz;
update agent_picks set first_at = created_at where first_at is null;
alter table agent_picks alter column first_at set default now();

create table if not exists buddy_models(id text primary key, label text not null, enabled boolean not null default true, is_default boolean not null default false, sort int not null default 0);
insert into buddy_models(id, label, enabled, is_default, sort) values ('gemini', 'Gemini', true, true, 1), ('claude', 'Claude', true, false, 2) on conflict (id) do nothing;
alter table buddy_models enable row level security;

create table if not exists role_brief_ai(role_id bigint not null references roles(id) on delete cascade, model text not null, brief jsonb not null, at timestamptz not null default now(), primary key(role_id, model));
alter table role_brief_ai enable row level security;
create table if not exists buddy_queue(owner uuid primary key references profiles(id) on delete cascade, at timestamptz not null default now());
alter table buddy_queue enable row level security;
create table if not exists buddy_log(id bigserial primary key, owner uuid, agent_id bigint, kind text not null, model text, ms int, ok boolean not null default true, note text, at timestamptz not null default now());
create index if not exists buddy_log_at on buddy_log(at);
alter table buddy_log enable row level security;
create table if not exists buddy_alerted(owner uuid not null, signal_id bigint not null, at timestamptz not null default now(), primary key(owner, signal_id));
alter table buddy_alerted enable row level security;

-- 외부 AI 3개 상한에서 house는 빼고 셈
create or replace function agent_create(p_name text, p_provider text default 'other', p_avatar text default 'r1') returns bigint
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); n int; aid bigint;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  select count(*) into n from agents where owner = u and revoked_at is null and provider <> 'house';
  if n >= 3 then raise exception '에이전트는 3개까지 연결할 수 있어요'; end if;
  if char_length(trim(coalesce(p_name,''))) < 1 then raise exception '이름을 넣어 주세요'; end if;
  insert into agents(owner, name, provider, avatar) values (u, left(trim(p_name),20), case when p_provider in ('claude','muse','dots','gemini') then p_provider else 'other' end, left(coalesce(p_avatar,'r1'),8)) returning id into aid;
  return aid;
end $$;

create or replace function _buddy_json(a agents) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', a.id, 'name', a.name, 'avatar', a.avatar, 'provider', a.provider,
    'model', coalesce(a.model, (select id from buddy_models where is_default limit 1)),
    'models', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'label', label) order by sort), '[]') from buddy_models where enabled),
    'today', (select count(*) from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day')) $$;

-- 유저용: 내 AI 짝꿍 만들기 또는 돌려받기(익명 로그인 포함)
create or replace function buddy_ensure(p_name text default null, p_avatar text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); a agents;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not exists(select 1 from profiles where id = u) then raise exception '프로필을 먼저 만들어 주세요'; end if;
  select * into a from agents where owner = u and provider = 'house' and revoked_at is null;
  if a.id is null then
    insert into agents(owner, name, provider, avatar)
    values (u, left(coalesce(nullif(trim(p_name),''), '짝꿍'), 20), 'house', left(coalesce(nullif(p_avatar,''), 'r1'), 8)) returning * into a;
  end if;
  return _buddy_json(a);
end $$;

-- 유저용: 이름, 얼굴, 모델 바꾸기(모델은 buddy_models에서 켜진 것만)
create or replace function buddy_set(p_name text default null, p_avatar text default null, p_model text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); a agents;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_model is not null and not exists(select 1 from buddy_models where id = p_model and enabled) then raise exception '고를 수 없는 모델이에요'; end if;
  update agents set name = coalesce(nullif(left(trim(p_name),20),''), name), avatar = coalesce(nullif(left(p_avatar,8),''), avatar), model = coalesce(p_model, model)
   where owner = u and provider = 'house' and revoked_at is null returning * into a;
  if a.id is null then raise exception 'AI 짝꿍이 아직 없어요'; end if;
  return _buddy_json(a);
end $$;

-- buddy 함수 깨우기(cron.job dc-recommend-w0의 Bearer를 씀)
create or replace function _buddy_wake() returns void language plpgsql security definer set search_path to 'public' as $$
declare b text;
begin
  select substring(command from 'Bearer [A-Za-z0-9._-]+') into b from cron.job where jobname = 'dc-recommend-w0';
  if b is null then return; end if;
  perform net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/buddy',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', b), body := '{}'::jsonb, timeout_milliseconds := 150000);
end $$;

-- 유저용: 앱을 열 때. 오늘 추천이 3개 미만이면 큐에 넣고 깨움(10분에 한 번)
create or replace function buddy_now() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); a agents; n int; q timestamptz; woke boolean := false;
begin
  if u is null then return null; end if;
  select * into a from agents where owner = u and provider = 'house' and revoked_at is null;
  if a.id is null then return null; end if;
  select count(*) into n from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day';
  if n < 3 then
    select at into q from buddy_queue where owner = u;
    if q is null or q < now() - interval '10 minutes' then
      insert into buddy_queue(owner, at) values (u, now()) on conflict (owner) do update set at = now();
      perform _buddy_wake(); woke := true;
    end if;
  end if;
  return _buddy_json(a) || jsonb_build_object('waking', woke);
end $$;

-- ===== Edge Function buddy 전용(service_role) =====
create or replace function buddy_take(lim int default 10) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  with t as (select owner from buddy_queue order by at limit least(greatest(coalesce(lim,10),1),50) for update skip locked),
  d as (delete from buddy_queue q using t where q.owner = t.owner returning q.owner)
  select coalesce(jsonb_agg(d.owner), '[]') into r from d;
  return r;
end $$;

-- 한 유저의 추천 재료: 짝꿍, 취향, 오늘 남은 수, 고를 배역(최애 배우가 후보인 배역, 검토 보도 난 배역, 표 많은 배역 순)
create or replace function buddy_ctx(p_owner uuid, lim int default 6) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare a agents; n int;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into a from agents where owner = p_owner and provider = 'house' and revoked_at is null;
  if a.id is null then return null; end if;
  select count(*) into n from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day';
  return jsonb_build_object(
    'agent', jsonb_build_object('id', a.id, 'name', a.name, 'model', coalesce(a.model, (select id from buddy_models where is_default limit 1))),
    'left', greatest(0, 3 - n),
    'taste', jsonb_build_object(
      'tastes', (select tastes from profiles where id = p_owner),
      'fans', (select coalesce(jsonb_agg(pe.name), '[]') from fan_follows f join people pe on pe.id = f.person_id where f.user_id = p_owner),
      'recent', (select coalesce(jsonb_agg(x), '[]') from (select jsonb_build_object('work', t.title, 'role', r.ch, 'pick', c.name) x
                  from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id join candidates c on c.id = v.candidate_id
                  where v.user_id = p_owner order by v.created_at desc limit 12) z)),
    'roles', (select coalesce(jsonb_agg(z.rid order by z.sc desc), '[]') from (
       select r.id rid,
         (case when exists(select 1 from candidates c join people pe on cs_norm(pe.name) = cs_norm(c.name) join fan_follows f on f.person_id = pe.id and f.user_id = p_owner where c.role_id = r.id) then 100 else 0 end)
         + (case when r.rumor_at is not null then 30 else 0 end)
         + least((select count(*) from votes v where v.role_id = r.id), 50) sc
       from roles r
       where r.stage in ('dream','rumor') and role_open(r.id)
         and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = p_owner)
         and not exists(select 1 from agent_picks p where p.role_id = r.id and p.agent_id = a.id)
         and not exists(select 1 from agent_decisions d where d.owner = p_owner and d.kind = 'pick' and d.ref_id = r.id and d.decision = 'rejected')
         and (select count(*) from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed')) >= 2
       order by sc desc, r.id desc limit least(greatest(coalesce(lim,6),1),12)) z));
end $$;

-- 배역 근거 캐시 읽기(7일 안이면 그대로 씀)와 쓰기
create or replace function buddy_brief(p_rid bigint, p_model text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare b jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select brief into b from role_brief_ai where role_id = p_rid and model = p_model and at > now() - interval '7 days';
  return jsonb_build_object('cached', b, 'src', mcp_role_brief(p_rid),
    'rtype', (select to_jsonb(rt) from (select * from roles where id = p_rid) rt) -> 'rtype');
end $$;
create or replace function buddy_brief_put(p_rid bigint, p_model text, p_brief jsonb) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  insert into role_brief_ai(role_id, model, brief, at) values (p_rid, p_model, p_brief, now())
  on conflict (role_id, model) do update set brief = excluded.brief, at = now();
end $$;

-- 추천 저장: 후보 검증, 하루 3개 상한, first_at은 처음 값 유지, 행동 기록과 지연 기록
create or replace function buddy_pick_put(p_aid bigint, p_rid bigint, p_cid bigint, p_why text, p_model text, p_ms int) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare o uuid; n int;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select owner into o from agents where id = p_aid and provider = 'house' and revoked_at is null;
  if o is null then raise exception 'no buddy'; end if;
  if not exists(select 1 from candidates where id = p_cid and role_id = p_rid) then raise exception 'not a candidate'; end if;
  if not exists(select 1 from roles where id = p_rid and stage in ('dream','rumor') and role_open(id)) then raise exception 'closed'; end if;
  select count(*) into n from agent_picks where agent_id = p_aid and created_at > now() - interval '1 day';
  if n >= 3 then return jsonb_build_object('ok', false, 'why', 'daily_cap'); end if;
  insert into agent_picks(agent_id, owner, role_id, candidate_id, why, model, created_at, first_at)
  values (p_aid, o, p_rid, p_cid, left(p_why, 300), p_model, now(), now())
  on conflict (agent_id, role_id) do update set candidate_id = excluded.candidate_id, why = excluded.why, model = excluded.model, created_at = now();
  insert into agent_acts(agent_id, owner, tool, target, args) values (p_aid, o, 'ai_pick', 'role:' || p_rid, jsonb_build_object('house', true, 'model', p_model));
  insert into buddy_log(owner, agent_id, kind, model, ms) values (o, p_aid, 'pick', p_model, p_ms);
  return jsonb_build_object('ok', true);
end $$;
create or replace function buddy_log_put(p_owner uuid, p_aid bigint, p_kind text, p_model text, p_ms int, p_ok boolean, p_note text) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  insert into buddy_log(owner, agent_id, kind, model, ms, ok, note) values (p_owner, p_aid, left(p_kind,20), p_model, p_ms, p_ok, left(p_note,300));
end $$;

-- 소문 알림(AI 없이): 짝꿍이 있는 유저에게, 최애 배우나 내가 고른 판에 새 검토 보도가 들어오면 짝꿍 이름으로 사이트 안 알림. 하루 2개
create or replace function buddy_rumor_alerts() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int := 0; r record; c int;
begin
  for r in
    select distinct on (a.owner, s.id) a.owner, a.id aid, a.name an, s.id sid, s.name actor, s.role_id, ro.ch, t.id tid, t.title
    from cast_signal s join roles ro on ro.id = s.role_id join topics t on t.id = ro.topic_id
    join agents a on a.provider = 'house' and a.revoked_at is null
    where s.stage = 'rumor' and coalesce(s.status,'') <> 'rejected' and s.created_at > now() - interval '6 hours' and s.role_id is not null
      and ro.stage in ('dream','rumor') and role_open(ro.id)
      and not exists(select 1 from votes v where v.role_id = s.role_id and v.user_id = a.owner)
      and (exists(select 1 from fan_follows f join people pe on pe.id = f.person_id where f.user_id = a.owner and cs_norm(pe.name) = cs_norm(s.name))
           or exists(select 1 from votes v join roles r2 on r2.id = v.role_id where v.user_id = a.owner and r2.topic_id = t.id))
      and not exists(select 1 from buddy_alerted b where b.owner = a.owner and b.signal_id = s.id)
  loop
    select count(*) into c from buddy_alerted where owner = r.owner and at > now() - interval '1 day';
    continue when c >= 2;
    insert into buddy_alerted(owner, signal_id) values (r.owner, r.sid) on conflict do nothing;
    insert into notices(user_id, kind, topic_id, body, link)
    values (r.owner, 'buddy', r.tid, r.an || ': ' || r.actor || ' 출연 검토 보도가 났어요. 《' || r.title || '》 ' || coalesce(r.ch,'') || ' 역, 소문 전에 고르면 적중 포인트 1.5배예요', '#' || r.tid);
    insert into agent_alerts(agent_id, owner, role_id, signal_id, at) values (r.aid, r.owner, r.role_id, r.sid, now());
    n := n + 1;
  end loop;
  return n;
end $$;

-- 매일 한 번: 최근 7일 안에 들른 유저 중 짝꿍이 있는 유저를 큐에 넣고 깨움(qa 계정 제외, 익명 포함)
create or replace function buddy_daily(lim int default 300) returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  insert into buddy_queue(owner, at)
  select a.owner, now() from agents a join profiles p on p.id = a.owner
  where a.provider = 'house' and a.revoked_at is null and coalesce(p.test_tag,'') <> 'qa'
    and (exists(select 1 from votes v where v.user_id = a.owner and v.created_at > now() - interval '7 days')
         or exists(select 1 from ux_events e where e.user_id = a.owner and e.created_at > now() - interval '7 days'))
    and (select count(*) from agent_picks k where k.agent_id = a.id and k.created_at > now() - interval '1 day') < 3
  limit least(greatest(coalesce(lim,300),1),2000)
  on conflict (owner) do update set at = now();
  get diagnostics n = row_count;
  if n > 0 then perform _buddy_wake(); end if;
  return n;
end $$;

-- 큐가 남아 있으면 다시 깨움(10분마다)
create or replace function buddy_drain() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  select count(*) into n from buddy_queue;
  if n > 0 then perform _buddy_wake(); end if;
  return n;
end $$;

-- 관리자: 모델별 비교
create or replace function buddy_model_stats(days int default 30) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return (select coalesce(jsonb_agg(x order by x->>'model'), '[]') from (
    select jsonb_build_object('model', m.model,
      'picks', (select count(*) from agent_picks p join agents a on a.id = p.agent_id where a.provider = 'house' and p.model = m.model and p.first_at > now() - make_interval(days => days)),
      'done', (select count(*) from agent_picks p join agents a on a.id = p.agent_id join roles r on r.id = p.role_id where a.provider = 'house' and p.model = m.model and r.stage in ('cast','airing') and r.actor is not null),
      'hits', (select count(*) from agent_picks p join agents a on a.id = p.agent_id join roles r on r.id = p.role_id join candidates c on c.id = p.candidate_id
               where a.provider = 'house' and p.model = m.model and r.stage in ('cast','airing') and r.actor is not null and cs_norm(c.name) = cs_norm(r.actor)),
      'accepted', (select count(*) from agent_decisions d join agent_picks p on p.owner = d.owner and p.role_id = d.ref_id join agents a on a.id = p.agent_id
                   where d.kind = 'pick' and d.decision = 'accepted' and a.provider = 'house' and p.model = m.model),
      'edited', (select count(*) from agent_decisions d join agent_picks p on p.owner = d.owner and p.role_id = d.ref_id join agents a on a.id = p.agent_id
                 where d.kind = 'pick' and d.decision = 'edited' and a.provider = 'house' and p.model = m.model),
      'rejected', (select count(*) from agent_decisions d join agent_picks p on p.owner = d.owner and p.role_id = d.ref_id join agents a on a.id = p.agent_id
                   where d.kind = 'pick' and d.decision = 'rejected' and a.provider = 'house' and p.model = m.model),
      'avg_ms', (select round(avg(ms)) from buddy_log l where l.model = m.model and l.ok and l.at > now() - make_interval(days => days)),
      'errors', (select count(*) from buddy_log l where l.model = m.model and not l.ok and l.at > now() - make_interval(days => days)),
      'users', (select count(*) from agents a where a.provider = 'house' and a.revoked_at is null and coalesce(a.model, (select id from buddy_models where is_default limit 1)) = m.model),
      'cost', (select jsonb_build_object('calls', coalesce(sum(calls),0), 'in', coalesce(sum(u_in),0), 'out', coalesce(sum(u_out),0)) from api_usage u
               where u.fn = 'buddy' and u.svc = case m.model when 'gemini' then 'gemini' when 'claude' then 'anthropic' else m.model end and u.day > current_date - days)) x
    from (select id model from buddy_models) m) z);
end $$;

revoke all on function _buddy_json(agents), _buddy_wake(), buddy_take(int), buddy_ctx(uuid, int), buddy_brief(bigint, text), buddy_brief_put(bigint, text, jsonb),
  buddy_pick_put(bigint, bigint, bigint, text, text, int), buddy_log_put(uuid, bigint, text, text, int, boolean, text), buddy_rumor_alerts(), buddy_daily(int), buddy_drain() from public, anon, authenticated;
grant execute on function buddy_ensure(text, text), buddy_set(text, text, text), buddy_now() to authenticated;
grant execute on function buddy_model_stats(int) to authenticated;

-- 리그와 소문 레이스에서 house 제외(서버 정의에서 조건만 더함)
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.agent_league'::regproc);
  n := replace(d, 'where a.revoked_at is null and coalesce(p.test_tag,'''') = ''''', 'where a.revoked_at is null and a.provider <> ''house'' and coalesce(p.test_tag,'''') = ''''');
  if n = d then raise exception 'agent_league pattern not found'; end if; execute n;
  d := pg_get_functiondef('public.rumor_race'::regproc);
  n := replace(d, 'join profiles p on p.id = a.owner where coalesce(p.test_tag,'''') = ''''', 'join profiles p on p.id = a.owner where a.provider <> ''house'' and coalesce(p.test_tag,'''') = ''''');
  if n = d then raise exception 'rumor_race pattern not found'; end if; execute n;
end $$;

-- cron: 매일 21:13 UTC(한국 오전 6:13) 큐 채우기, 10분마다 남은 큐 처리, 매시 소문 알림
select cron.schedule('dc-buddy-daily', '13 21 * * *', $c$select buddy_daily(300)$c$);
select cron.schedule('dc-buddy-drain', '*/10 * * * *', $c$select buddy_drain()$c$);
select cron.schedule('dc-buddy-rumor', '41 * * * *', $c$select buddy_rumor_alerts()$c$);
