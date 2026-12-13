-- 306 (12/13 비용 점검): vs_pair가 한 번에 1.8초. 후보 쌍(약 9,000개)마다 vs_log와 candidates를 하위 질의로 다섯 번씩 찾던 것을,
-- vs_log 집계와 내가 본 대결을 한 번만 모아 붙이는 방식으로 바꿈. 고르는 규칙과 점수, 돌려주는 모양은 그대로
create or replace function public.vs_pair(s text default ''::text, prefer text default null::text, avoid bigint[] default '{}'::bigint[])
 returns jsonb language sql security definer set search_path to 'public'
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
