-- 12/3: 촉(VS 한판에서 누가 더 뽑힐까?)에 걸린 쌍이 VS 한판에 실제로 나오게
-- 1) 촉에 걸린 쌍은 후보 묶음(in_set)에서 빠졌어도 대결에 나옴 2) 가산점 45 -> 150 (한 사람에게 같은 쌍은 한 번뿐이라 몰리지 않음)
-- 3) 결과에 pm(촉 id)을 실어 화면에 "촉 걸린 대결" 표시
CREATE OR REPLACE FUNCTION public.vs_pair(s text DEFAULT ''::text, prefer text DEFAULT NULL::text, avoid bigint[] DEFAULT '{}'::bigint[])
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with r as (
    select r.id, r.ch, r.orig, t.id tid, t.title, t.cat
    from roles r join topics t on t.id = r.topic_id
    where t.closed_at is null and t.opens_at <= now() and r.stage in ('dream','rumor') and r.slot is not null
      and coalesce(r.kind,'actor') = 'actor' and not (r.id = any(avoid))
  ), pmc as (
    select (ref->>'pk') pk, a, b from pm_market where kind = 'vs' and status = 'open' and coalesce((ref->>'to')::timestamptz, resolve_at) > now()
  ), c as (
    select c.id, c.role_id, c.name, coalesce(vr.r, 1500) elo
    from candidates c join actor_meta m on m.name = c.name and m.ok and m.face is not null
    left join vs_rating vr on vr.cand_id = c.id
    where (c.in_set or exists(select 1 from pmc where c.id in (pmc.a, pmc.b))) and c.role_id in (select id from r)
  ), p as (
    select a.role_id, least(a.id,b.id) lo, greatest(a.id,b.id) hi, abs(a.elo - b.elo) gap,
      'role:'||a.role_id||':'||least(a.id,b.id)||':'||greatest(a.id,b.id) pk
    from c a join c b on a.role_id = b.role_id and a.id < b.id
  ), st as (
    select p.*,
      (select count(*) from vs_log l where l.user_id is not null and l.pkey = p.pk and not l.bad and l.win is not null) n,
      (select count(*) from vs_log l where l.user_id is not null and l.pkey = p.pk and not l.bad and l.win = p.lo) wl,
      exists(select 1 from vs_log l where l.pkey = p.pk and ((auth.uid() is not null and l.user_id = auth.uid()) or (s <> '' and l.sid = s))) seen,
      exists(select 1 from pmc where pmc.pk = p.pk) ispm
    from p
  ), sc as (
    select st.*, r.ch, r.orig, r.tid, r.title, r.cat,
      (case when prefer is not null and r.tid = prefer then 60 else 0 end)
      + 40.0 / (1 + n) + 30 * exp(-gap / 100.0) + random() * 25 + case when ispm then 150 else 0 end score
    from st join r on r.id = st.role_id
    where not seen and (ispm or not (n >= 30 and greatest(wl, n - wl)::real / n >= 0.7))
      and (ispm or (select in_set from candidates where id = st.lo) and (select in_set from candidates where id = st.hi))
  ), best as (select sc.*, random() < .5 flip from sc order by score desc limit 1)
  select jsonb_build_object('rid', b.role_id, 'ch', b.ch, 'orig', b.orig, 'tid', b.tid, 'title', b.title, 'cat', b.cat, 'pk', b.pk, 'n', b.n,
    'pm', (select id from pm_market where kind = 'vs' and status = 'open' and coalesce((ref->>'to')::timestamptz, resolve_at) > now() and ref->>'pk' = b.pk limit 1),
    'a', (select jsonb_build_object('candidate_id', x.id, 'name', x.name) from candidates x where x.id = case when b.flip then b.hi else b.lo end),
    'b', (select jsonb_build_object('candidate_id', x.id, 'name', x.name) from candidates x where x.id = case when b.flip then b.lo else b.hi end))
  from best b;
$function$;
