-- 231 (12/8 David, 캔버스 1번과 2번): 덱 배역 미리 고르기(클로디 픽)와 후보 추가 때 새 후보 5명, buddy 함수 호출 인증
-- 1) 덱 미리 고르기: 클라이언트가 덱 앞 배역을 buddy_prefetch로 보내면 buddy_prefer에 담고 큐에 넣음. buddy_ctx가 그 배역을 먼저, 한 번에 최대 6개
--    하루 상한: 짝꿍 픽 20개(예전 3개), 유저별 하루 AI 호출 4회(buddy_take)는 그대로
-- 2) 새 후보: 우리 배우 풀(cast_pool + people 필모)에서 같은 권역, 같은 성별, 이미 후보 아닌 배우 30명을 먼저 뽑고 AI는 그중 5명만 고름. 유저x배역 7일 캐시
-- 3) buddy 함수 일괄 처리는 x-buddy-key(ops_secret buddy_wake) 또는 service role만, 새 후보 모드는 유저 JWT로 본인만
create table if not exists buddy_prefer (owner uuid primary key references auth.users(id) on delete cascade, rids bigint[] not null, at timestamptz not null default now());
alter table buddy_prefer enable row level security;
create table if not exists buddy_addcands (owner uuid not null references auth.users(id) on delete cascade, role_id bigint not null, items jsonb not null default '[]', model text,
  at timestamptz not null default now(), primary key (owner, role_id));
alter table buddy_addcands enable row level security;
insert into ops_secret(k, v) values ('buddy_wake', encode(gen_random_bytes(24), 'hex')) on conflict (k) do nothing;

create or replace function public.buddy_key_ok(p_k text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(auth.role(),'') = 'service_role' and exists(select 1 from ops_secret where k = 'buddy_wake' and v = p_k) $$;
revoke all on function public.buddy_key_ok(text) from public, anon, authenticated;
grant execute on function public.buddy_key_ok(text) to service_role;

create or replace function public._buddy_wake() returns void language plpgsql security definer set search_path to 'public' as $function$
declare b text; kk text;
begin
  select substring(command from 'Bearer [A-Za-z0-9._-]+') into b from cron.job where jobname = 'dc-recommend-w0';
  select v into kk from ops_secret where k = 'buddy_wake';
  if b is null or kk is null then return; end if;
  perform net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/buddy',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', b, 'x-buddy-key', kk), body := '{}'::jsonb, timeout_milliseconds := 150000);
end $function$;

-- 덱 앞 배역 미리 고르기
create or replace function public.buddy_prefetch(rids bigint[]) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); a agents; R bigint[]; q timestamptz; n int;
begin
  if u is null then return null; end if;
  select * into a from agents where owner = u and provider = 'house' and revoked_at is null;
  if a.id is null or _ext_agent_on(u) then return jsonb_build_object('ok', false); end if;
  select array_agg(x order by o) into R from (
    select x, o from unnest(coalesce(rids, '{}')) with ordinality t(x, o)
    where o <= 8 and exists(select 1 from roles r where r.id = x and r.stage in ('dream','rumor') and role_open(r.id))
      and not exists(select 1 from votes v where v.role_id = x and v.user_id = u)
      and not exists(select 1 from agent_picks p join agents g on g.id = p.agent_id and g.revoked_at is null where p.owner = u and p.role_id = x)
      and not exists(select 1 from agent_decisions d where d.owner = u and d.kind = 'pick' and d.ref_id = x)
      and (select count(*) from candidates c where c.role_id = x and (c.in_set or c.pick = 'seed')) >= 2) z;
  if R is null then return jsonb_build_object('ok', true, 'need', 0); end if;
  select count(*) into n from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day';
  if n >= 20 then return jsonb_build_object('ok', false, 'why', 'daily_cap'); end if;
  insert into buddy_prefer(owner, rids, at) values (u, R, now()) on conflict (owner) do update set rids = excluded.rids, at = now();
  select at into q from buddy_queue where owner = u;
  if q is null or q < now() - interval '3 minutes' then
    insert into buddy_queue(owner, at) values (u, now()) on conflict (owner) do update set at = now();
    perform _buddy_wake();
  end if;
  return jsonb_build_object('ok', true, 'need', array_length(R, 1));
end $function$;
revoke all on function public.buddy_prefetch(bigint[]) from public, anon;
grant execute on function public.buddy_prefetch(bigint[]) to authenticated;

-- 짝꿍 맥락: 닉네임, 덱 우선 배역, 덱 우선이면 한 번에 최대 6개(하루 20개)
create or replace function public.buddy_ctx(p_owner uuid, lim integer default 6) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare a agents; n int; pr bigint[];
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into a from agents where owner = p_owner and provider = 'house' and revoked_at is null;
  if a.id is null then return null; end if;
  select count(*) into n from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day';
  select rids into pr from buddy_prefer where owner = p_owner and at > now() - interval '1 hour';
  update buddy_prefer set at = 'epoch' where owner = p_owner;
  return jsonb_build_object(
    'agent', jsonb_build_object('id', a.id, 'name', a.name, 'model', coalesce(a.model, (select id from buddy_models where is_default limit 1))),
    'nick', (select nickname from profiles where id = p_owner),
    'left', case when pr is not null then greatest(0, least(6, 20 - n)) else greatest(0, 3 - n) end,
    'prefer', coalesce(to_jsonb(pr), '[]'::jsonb),
    'learn', _buddy_learn(p_owner),
    'taste', jsonb_build_object(
      'tastes', (select tastes from profiles where id = p_owner),
      'fans', (select coalesce(jsonb_agg(pe.name), '[]') from fan_follows f join people pe on pe.id = f.person_id where f.user_id = p_owner),
      'recent', (select coalesce(jsonb_agg(x), '[]') from (select jsonb_build_object('work', t.title, 'role', r.ch, 'pick', c.name) x
                  from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id join candidates c on c.id = v.candidate_id
                  where v.user_id = p_owner order by v.created_at desc limit 12) z)),
    'roles', (select coalesce(jsonb_agg(z.rid order by z.sc desc), '[]') from (
       select r.id rid,
         (case when r.id = any(coalesce(pr, '{}')) then 1000 - coalesce(array_position(pr, r.id), 0) else 0 end)
         + (case when exists(select 1 from candidates c join people pe on cs_norm(pe.name) = cs_norm(c.name) join fan_follows f on f.person_id = pe.id and f.user_id = p_owner where c.role_id = r.id) then 100 else 0 end)
         + (case when r.rumor_at is not null then 30 else 0 end)
         + least((select count(*) from votes v where v.role_id = r.id), 50) sc
       from roles r
       where r.stage in ('dream','rumor') and role_open(r.id)
         and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = p_owner)
         and not exists(select 1 from agent_picks p where p.role_id = r.id and p.agent_id = a.id)
         and not exists(select 1 from agent_decisions d where d.owner = p_owner and d.kind = 'pick' and d.ref_id = r.id and d.decision = 'rejected')
         and (select count(*) from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed')) >= 2
       order by sc desc, r.id desc limit least(greatest(coalesce(lim,6),1),12)) z));
end $function$;

-- 짝꿍 픽 하루 상한 20
do $$ declare d text;
begin
  d := pg_get_functiondef('public.buddy_pick_put(bigint,bigint,bigint,text,text,integer,jsonb)'::regprocedure);
  if position('if n >= 3 then' in d) = 0 then raise exception 'buddy_pick_put 정의가 예상과 달라요'; end if;
  execute replace(d, 'if n >= 3 then', 'if n >= 20 then');
end $$;

-- 새 후보 재료: 같은 권역, 같은 성별, 아직 후보 아닌 배우 30명 + 필모 4편
create or replace function public.buddy_addcands_src(p_owner uuid, p_rid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare r roles; t topics; reg text; c jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into r from roles where id = p_rid;
  if r.id is null or r.stage not in ('dream','rumor') or not role_open(r.id) then return null; end if;
  select * into t from topics where id = r.topic_id;
  select items into c from buddy_addcands where owner = p_owner and role_id = p_rid and at > now() - interval '7 days';
  if c is not null then return jsonb_build_object('cached', c); end if;
  reg := coalesce(('{"k2us":"intl","k2cn":"cn","k2tw":"tw","k2hk":"hk","k2jp":"jp","us2k":"kr","jp2k":"kr"}'::jsonb) ->> t.cat, t.work->>'region', 'kr');
  return jsonb_build_object(
    'role', jsonb_build_object('id', r.id, 'ch', r.ch, 'descr', r.descr, 'age', r.age_hint, 'work', t.title, 'cat', t.cat),
    'existing', (select coalesce(jsonb_agg(name), '[]') from candidates where role_id = r.id),
    'pool', (select coalesce(jsonb_agg(x order by sc desc), '[]') from (
      select jsonb_build_object('id', p.id, 'name', p.name,
        'works', (select coalesce(jsonb_agg(w->>'title' || coalesce(' (' || nullif(w->>'year','') || ')', '')), '[]') from (select w from jsonb_array_elements(coalesce(pe.profile->'works','[]')) w order by coalesce((w->>'votes')::int, 0) desc limit 4) ww),
        'fan', exists(select 1 from fan_follows f where f.user_id = p_owner and f.person_id = p.person_id),
        'picked_before', exists(select 1 from votes v join candidates c2 on c2.id = v.candidate_id where v.user_id = p_owner and (c2.person_id = p.person_id or c2.name = p.name))) x,
        coalesce(p.pop, 0)
        + (case when exists(select 1 from fan_follows f where f.user_id = p_owner and f.person_id = p.person_id) then 60 else 0 end)
        + (case when exists(select 1 from votes v join candidates c2 on c2.id = v.candidate_id where v.user_id = p_owner and (c2.person_id = p.person_id or c2.name = p.name)) then 30 else 0 end) sc
      from cast_pool p left join people pe on pe.id = p.person_id
      where p.kind = 'actor' and not coalesce(p.blocked, false) and p.died is null and p.person_id is not null and not coalesce(pe.blocked, false)
        and (p.region = reg or reg = any(coalesce(p.regions, '{}')))
        and (r.gender is null or p.gender = r.gender)
        and not exists(select 1 from candidates c3 where c3.role_id = r.id and (c3.person_id = p.person_id or cs_norm(c3.name) = cs_norm(p.name)))
      order by sc desc limit 30) z));
end $function$;
revoke all on function public.buddy_addcands_src(uuid, bigint) from public, anon, authenticated;
grant execute on function public.buddy_addcands_src(uuid, bigint) to service_role;

create or replace function public.buddy_addcands_put(p_owner uuid, p_rid bigint, p_items jsonb, p_model text) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare L jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('pid', pe.id, 'name', pe.name, 'why', left(e.value->>'why', 80)) order by e.ordinality), '[]') into L
  from jsonb_array_elements(coalesce(p_items, '[]')) with ordinality e join cast_pool cp on cp.id = (e.value->>'id')::bigint join people pe on pe.id = cp.person_id
  where (e.value->>'id') ~ '^\d+$';
  L := (select coalesce(jsonb_agg(v), '[]') from (select v from jsonb_array_elements(L) v limit 5) z);
  insert into buddy_addcands(owner, role_id, items, model, at) values (p_owner, p_rid, L, p_model, now())
  on conflict (owner, role_id) do update set items = excluded.items, model = excluded.model, at = now();
  return L;
end $function$;
revoke all on function public.buddy_addcands_put(uuid, bigint, jsonb, text) from public, anon, authenticated;
grant execute on function public.buddy_addcands_put(uuid, bigint, jsonb, text) to service_role;

-- 화면: 캐시가 있으면 바로(이미 후보가 된 배우는 빼고), 없으면 null(클라이언트가 buddy 함수를 부름)
create or replace function public.my_addcands(p_rid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with u as (select auth.uid() uid), a as (select g.* from agents g, u where g.owner = u.uid and g.provider = 'house' and g.revoked_at is null)
  select case when not exists(select 1 from a) then jsonb_build_object('agent', null)
    when _ext_agent_on((select uid from u)) then jsonb_build_object('agent', null, 'paused', true)
    else jsonb_build_object('agent', (select jsonb_build_object('name', name, 'avatar', avatar) from a),
      'items', (select jsonb_agg(i) from buddy_addcands b, u, jsonb_array_elements(b.items) i where b.owner = u.uid and b.role_id = p_rid and b.at > now() - interval '7 days'
                  and not exists(select 1 from candidates c where c.role_id = p_rid and c.person_id = (i->>'pid')::bigint)))
  end $function$;
grant execute on function public.my_addcands(bigint) to authenticated;
