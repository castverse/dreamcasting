-- 변신 지수: 투표에 더해 1:1 대결 승리표(vs_log.win)도 신호로 씀
create or replace function public.actor_transform(pid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with past as (select genre_grp(g) grp, count(*) n from credit c join work w on w.id = c.work_id, unnest(w.genres) g where c.person_id = pid group by 1 having genre_grp(g) is not null),
  main as (select grp from past order by n desc limit 2),
  vv as (select ro.topic_id from votes v join candidates c on c.id = v.candidate_id join roles ro on ro.id = v.role_id where c.person_id = pid
         union all select ro.topic_id from votes_archive v join candidates c on c.id = v.candidate_id join roles ro on ro.id = v.role_id where c.person_id = pid
         union all select ro.topic_id from vs_log l join candidates c on c.id = l.win join roles ro on ro.id = c.role_id where c.person_id = pid and not coalesce(l.bad, false)),
  tg as (select t.id topic_id, array_remove(array_agg(distinct genre_grp(g)), null) grps from topics t, jsonb_array_elements_text(coalesce(t.work->'genres', '[]'::jsonb)) g
         where t.id in (select topic_id from vv) group by t.id),
  ev as (select coalesce(tg.grps, '{}') grps from vv left join tg on tg.topic_id = vv.topic_id),
  ev2 as (select grps, (cardinality(grps) > 0 and not (grps && array(select grp from main))) tr from ev)
  select case when (select count(*) from ev2) < 3 or not exists (select 1 from main) then jsonb_build_object('n', (select count(*) from ev2)) else jsonb_build_object(
    'n', (select count(*) from ev2), 'index', round(100.0 * (select count(*) from ev2 where tr) / (select count(*) from ev2)),
    'main', (select jsonb_agg(grp) from main),
    'want', (select g from (select unnest(grps) g from ev2 where tr) q group by g order by count(*) desc limit 1)) end
$$;

create or replace function public.transform_board(lim int default 10) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with s as (
    select c.person_id pid from votes v join candidates c on c.id = v.candidate_id where v.created_at > now() - interval '60 days' and c.person_id is not null
    union all select c.person_id from vs_log l join candidates c on c.id = l.win where l.at > now() - interval '60 days' and c.person_id is not null and not coalesce(l.bad, false)),
  c as (select pid, count(*) n from s group by 1 having count(*) >= 5 order by count(*) desc limit 120),
  t as (select c.pid, actor_transform(c.pid) x from c join people p on p.id = c.pid and not coalesce(p.blocked, false) and p.died is null)
  select coalesce(jsonb_agg(jsonb_build_object('pid', t.pid, 'name', p.name, 'index', (x->>'index')::int, 'want', x->>'want', 'main', x->'main', 'n', (x->>'n')::int) order by (x->>'index')::int desc, (x->>'n')::int desc), '[]'::jsonb)
  from (select * from t where x ? 'index' and (x->>'index')::int > 0 order by (x->>'index')::int desc, (x->>'n')::int desc limit least(greatest(lim, 1), 30)) t join people p on p.id = t.pid
$$;
