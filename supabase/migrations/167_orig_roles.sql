-- 12/3 배우 페이지: 이 배우가 원작(오리지널) 배우였던 배역에 다른 배우들이 얼마나 추천, 득표하고 있는지
-- orig_roles(pid) -> [{rid, ch, tid, title, open, closes_at, total, cands:[{name, pid, votes}]}] (배역 최대 12, 후보 상위 4, 원작 배우 본인은 뺌)
create or replace function public.orig_roles(pid bigint)
returns jsonb language sql stable security definer set search_path=public as $$
  with r as (
    select ro.id rid, ro.ch, t.id tid, t.title, t.closes_at, (t.closed_at is null and t.closes_at>now()) open
    from roles ro join topics t on t.id=ro.topic_id
    where ro.orig_pid=pid and (t.opens_at is null or t.opens_at<=now())
  ), c as (
    select r.rid, ca.name, ca.person_id, coalesce(sum(v.weight),0) votes
    from r join candidates ca on ca.role_id=r.rid left join votes v on v.candidate_id=ca.id
    where ca.person_id is distinct from pid
    group by r.rid, ca.id, ca.name, ca.person_id
  )
  select coalesce(jsonb_agg(x order by x->>'open' desc, (x->>'total')::numeric desc),'[]'::jsonb) from (
    select jsonb_build_object('rid',r.rid,'ch',r.ch,'tid',r.tid,'title',r.title,'open',r.open,'closes_at',r.closes_at,
      'total',(select coalesce(sum(votes),0) from c where c.rid=r.rid),
      'cands',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'pid',person_id,'votes',votes) order by votes desc, name),'[]'::jsonb) from (select * from c where c.rid=r.rid order by votes desc, name limit 4) z)) x
    from r limit 12) q
$$;
grant execute on function public.orig_roles(bigint) to anon, authenticated;
