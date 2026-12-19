-- 366: VS 한판 대결 후보 미리 계산하기(12/18 스모크 테스트: vs_pair가 호출마다 약 1.1초, 동시 3명에서 10% 시간 초과)
-- 원인: 호출마다 열린 배역 전체의 후보 쌍(약 1.5만 개)을 새로 만들고, vs_log 전체를 다시 집계하고, 후보마다 사진과 동명이인 검사를 다시 함
-- 바꾼 것: 사람과 상관없는 재료(쌍, 기본 점수 재료 gap, 득표 n/wl, 촉 여부)는 vs_pair_pool 표에 미리 계산(5분마다 다시)
--         사람마다 다른 것(이미 본 대결, 건너뛴 배역 avoid, prefer 판, 무작위)과 지금 열려 있는지, 후보가 숨겨졌는지는 매번 실시간으로 확인
-- 점수식과 거르기 규칙은 예전 vs_pair와 같음. 표가 비어 있으면(처음 반영 직후 등) 예전 계산(_vs_pair_live)으로 대신함

create table if not exists public.vs_pair_pool (
  pk text primary key,
  role_id bigint not null,
  tid text,
  lo bigint not null,
  hi bigint not null,
  gap real not null,
  both_in boolean not null,
  n int not null default 0,
  wl int not null default 0,
  ispm boolean not null default false,
  built_at timestamptz not null default now()
);
create index if not exists vs_pair_pool_role on public.vs_pair_pool(role_id);
alter table public.vs_pair_pool enable row level security;
revoke all on public.vs_pair_pool from anon, authenticated;

-- 예전 vs_pair 그대로(이름만 바꿈): 표가 비었을 때 대신 쓰고, 새 함수와 결과 비교용
create or replace function public._vs_pair_live(s text default ''::text, prefer text default null::text, avoid bigint[] default '{}'::bigint[])
 returns jsonb
 language sql
 security definer
 set search_path to 'public'
as $function$
  with r as (
    select r.id, r.ch, r.orig, t.id tid, t.title, t.cat
    from roles r join topics t on t.id = r.topic_id
    where t.closed_at is null and t.opens_at <= now() and r.stage in ('dream','rumor') and r.slot is not null
      and coalesce(r.kind,'actor') = 'actor' and not (r.id = any(avoid))
  ), pmc as (
    select (ref->>'pk') pk, a, b from pm_market where kind = 'vs' and status = 'open' and coalesce((ref->>'to')::timestamptz, resolve_at) > now()
  ), c as (
    select c.id, c.role_id, c.name, c.in_set, coalesce(vr.r, 1500) elo
    from candidates c left join actor_meta m on m.name = c.name
    left join vs_rating vr on vr.cand_id = c.id
    where coalesce(m.ok, true) and not _name_amb(c.name)
      and (m.face is not null or exists(select 1 from tmdb_cache k where k.k = 'p:' || c.name and k.url is not null))
      and (c.in_set or exists(select 1 from pmc where c.id in (pmc.a, pmc.b))) and c.role_id in (select id from r)
  ), p as (
    select a.role_id, least(a.id,b.id) lo, greatest(a.id,b.id) hi, abs(a.elo - b.elo) gap, (a.in_set and b.in_set) both_in,
      'role:'||a.role_id||':'||least(a.id,b.id)||':'||greatest(a.id,b.id) pk
    from c a join c b on a.role_id = b.role_id and a.id < b.id
  ), ls as (
    select l.pkey, count(*) n, count(*) filter (where l.win = split_part(l.pkey, ':', 3)::bigint) wl
    from vs_log l where l.pkey like 'role:%' and l.user_id is not null and not l.bad and l.win is not null group by l.pkey
  ), seen as (
    select distinct l.pkey from vs_log l where (auth.uid() is not null and l.user_id = auth.uid()) or (s <> '' and l.sid = s)
  ), st as (
    select p.*, coalesce(ls.n, 0) n, coalesce(ls.wl, 0) wl, exists(select 1 from pmc where pmc.pk = p.pk) ispm
    from p left join ls on ls.pkey = p.pk
    where not exists(select 1 from seen where seen.pkey = p.pk)
  ), sc as (
    select st.*, r.ch, r.orig, r.tid, r.title, r.cat,
      (case when prefer is not null and r.tid = prefer then 1000 else 0 end)
      + 40.0 / (1 + n) + 30 * exp(-gap / 100.0) + random() * 25 + case when ispm then 150 else 0 end score
    from st join r on r.id = st.role_id
    where (ispm or not (n >= 30 and greatest(wl, n - wl)::real / n >= 0.7))
      and (ispm or both_in)
  ), best as (select sc.*, random() < .5 flip from sc order by score desc limit 1)
  select jsonb_build_object('rid', b.role_id, 'ch', b.ch, 'orig', b.orig, 'tid', b.tid, 'title', b.title, 'cat', b.cat, 'pk', b.pk, 'n', b.n,
    'pm', (select id from pm_market where kind = 'vs' and status = 'open' and coalesce((ref->>'to')::timestamptz, resolve_at) > now() and ref->>'pk' = b.pk limit 1),
    'a', (select jsonb_build_object('candidate_id', x.id, 'name', x.name) from candidates x where x.id = case when b.flip then b.hi else b.lo end),
    'b', (select jsonb_build_object('candidate_id', x.id, 'name', x.name) from candidates x where x.id = case when b.flip then b.lo else b.hi end))
  from best b;
$function$;
revoke execute on function public._vs_pair_live(text, text, bigint[]) from public, anon, authenticated;

-- 미리 계산: 예전 vs_pair의 r, pmc, c, p, ls를 그대로 한 번 돌려 표에 넣음(사람과 무관한 부분만)
create or replace function public.vs_pool_refresh()
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare k int;
begin
  if not pg_try_advisory_xact_lock(hashtext('vs_pool_refresh')) then return -1; end if;
  create temp table _vp on commit drop as
  with r as (
    select r.id, t.id tid from roles r join topics t on t.id = r.topic_id
    where t.closed_at is null and t.opens_at <= now() and r.stage in ('dream','rumor') and r.slot is not null
      and coalesce(r.kind,'actor') = 'actor'
  ), pmc as (
    select (ref->>'pk') pk, a, b from pm_market where kind = 'vs' and status = 'open' and coalesce((ref->>'to')::timestamptz, resolve_at) > now()
  ), c as (
    select c.id, c.role_id, c.in_set, coalesce(vr.r, 1500) elo
    from candidates c left join actor_meta m on m.name = c.name
    left join vs_rating vr on vr.cand_id = c.id
    where coalesce(m.ok, true) and not _name_amb(c.name)
      and (m.face is not null or exists(select 1 from tmdb_cache k where k.k = 'p:' || c.name and k.url is not null))
      and (c.in_set or exists(select 1 from pmc where c.id in (pmc.a, pmc.b))) and c.role_id in (select id from r)
  ), p as (
    select a.role_id, least(a.id,b.id) lo, greatest(a.id,b.id) hi, abs(a.elo - b.elo) gap, (a.in_set and b.in_set) both_in,
      'role:'||a.role_id||':'||least(a.id,b.id)||':'||greatest(a.id,b.id) pk
    from c a join c b on a.role_id = b.role_id and a.id < b.id
  ), ls as (
    select l.pkey, count(*) n, count(*) filter (where l.win = split_part(l.pkey, ':', 3)::bigint) wl
    from vs_log l where l.pkey like 'role:%' and l.user_id is not null and not l.bad and l.win is not null group by l.pkey
  )
  select p.pk, p.role_id, (select r.tid from r where r.id = p.role_id) tid, p.lo, p.hi, p.gap::real gap, p.both_in, coalesce(ls.n, 0)::int n, coalesce(ls.wl, 0)::int wl,
    exists(select 1 from pmc where pmc.pk = p.pk) ispm
  from p left join ls on ls.pkey = p.pk;
  delete from vs_pair_pool where pk not in (select pk from _vp);
  insert into vs_pair_pool(pk, role_id, tid, lo, hi, gap, both_in, n, wl, ispm, built_at)
  select pk, role_id, tid, lo, hi, gap, both_in, n, wl, ispm, now() from _vp
  on conflict (pk) do update set role_id = excluded.role_id, tid = excluded.tid, lo = excluded.lo, hi = excluded.hi, gap = excluded.gap,
    both_in = excluded.both_in, n = excluded.n, wl = excluded.wl, ispm = excluded.ispm, built_at = excluded.built_at;
  get diagnostics k = row_count;
  return k;
end $function$;
revoke execute on function public.vs_pool_refresh() from public, anon, authenticated;

-- 새 vs_pair: 같은 이름과 인자, 같은 결과 모양
-- 1단계: 미리 계산한 표에서만 점수를 매겨 상위 60쌍을 뽑음(조인 없음)
-- 2단계: 그 60쌍만 지금 열려 있는지, 후보가 숨겨지지 않았는지 확인해 가장 높은 쌍. 60쌍이 모두 막혔으면 전체를 확인
create or replace function public.vs_pair(s text default ''::text, prefer text default null::text, avoid bigint[] default '{}'::bigint[])
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare out jsonb; me_key text := auth.uid()::text; v_sid text := nullif(s, ''); k int;
begin
  if not exists (select 1 from vs_pair_pool limit 1) then return _vs_pair_live(s, prefer, avoid); end if;
  foreach k in array array[60, 1000000] loop
    with seen as (
      select l.pkey from vs_log l where coalesce(l.user_id::text, l.sid) in (me_key, v_sid)
    ), top as (
      select p.*,
        (case when prefer is not null and p.tid = prefer then 1000 else 0 end)
        + 40.0 / (1 + p.n) + 30 * exp(-p.gap / 100.0) + random() * 25 + case when p.ispm then 150 else 0 end score
      from vs_pair_pool p
      where not (p.role_id = any(avoid)) and (p.ispm or p.both_in)
        and (p.ispm or not (p.n >= 30 and greatest(p.wl, p.n - p.wl)::real / p.n >= 0.7))
        and not exists (select 1 from seen where seen.pkey = p.pk)
      order by score desc limit k
    ), sc as (
      select top.*, r.ch, r.orig, t.title, t.cat
      from top
      join roles r on r.id = top.role_id
      join topics t on t.id = r.topic_id
      join candidates ca on ca.id = top.lo
      join candidates cb on cb.id = top.hi
      where t.closed_at is null and t.opens_at <= now() and r.stage in ('dream','rumor') and r.slot is not null
        and coalesce(r.kind,'actor') = 'actor'
        and (top.ispm or (ca.in_set and cb.in_set))
    ), best as (select sc.*, random() < .5 flip from sc order by score desc limit 1)
    select jsonb_build_object('rid', b.role_id, 'ch', b.ch, 'orig', b.orig, 'tid', b.tid, 'title', b.title, 'cat', b.cat, 'pk', b.pk, 'n', b.n,
      'pm', (select id from pm_market where kind = 'vs' and status = 'open' and coalesce((ref->>'to')::timestamptz, resolve_at) > now() and ref->>'pk' = b.pk limit 1),
      'a', (select jsonb_build_object('candidate_id', x.id, 'name', x.name) from candidates x where x.id = case when b.flip then b.hi else b.lo end),
      'b', (select jsonb_build_object('candidate_id', x.id, 'name', x.name) from candidates x where x.id = case when b.flip then b.lo else b.hi end))
    into out from best b;
    exit when out is not null;
  end loop;
  return out;
end $function$;

select vs_pool_refresh();

do $$ begin
  if not exists (select 1 from cron.job where jobname = 'dc-vs-pool') then
    perform cron.schedule('dc-vs-pool', '*/5 * * * *', 'select public.vs_pool_refresh()');
  end if;
end $$;
