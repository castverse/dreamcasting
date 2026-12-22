-- 399 되돌리기: arc_mine을 380 정의로
create or replace function public.arc_mine(p_rids bigint[] default '{}'::bigint[], p_cids bigint[] default '{}'::bigint[])
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with v as (select role_id rid, candidate_id cid, created_at at from votes where auth.uid() is not null and user_id = auth.uid()
      union all select r, c, now() from unnest(p_rids[1:200], p_cids[1:200]) u(r, c) where auth.uid() is null),
  x as (select v.at, r.rtype, topic_tmdb_key(t.work) k, t.title, t.work->>'poster' po, coalesce(c.person_id, case when v.cid < 0 then -v.cid end) pid
      from v join roles r on r.id = v.rid join topics t on t.id = r.topic_id left join candidates c on c.id = v.cid and c.role_id = r.id
      where coalesce(t.opens_at, now()) <= now() and coalesce(t.auto->>'status','approved') = 'approved'),
  a as (select p.id, p.name, max(x.at) at from x join people p on p.id = x.pid where p.merged_into is null and not coalesce(p.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = p.id and ps.status = 'hidden') group by 1,2),
  s as (select media || ':' || tmdb_id k, title, score, updated_at at from work_scores where auth.uid() is not null and user_id = auth.uid()),
  w as (select k, max(title) title, max(po) po, bool_or(c) cast_, max(score) score, max(at) at from
      (select k, title, po, true c, null::int score, at from x where k is not null union all select s.k, s.title, (select poster from ip_work i where i.key = s.k), false, s.score, s.at from s) q group by k)
  select jsonb_build_object('pn', (select count(*) from a), 'wn', (select count(*) from w), 'sn', (select count(*) from s),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id',id,'n',name,'p',_arc_face(id)) order by at desc) from (select * from a order by at desc limit 200) z), '[]'),
    'works', coalesce((select jsonb_agg(jsonb_build_object('k',k,'t',title,'p',po,'c',cast_,'s',score) order by at desc) from (select * from w order by at desc limit 200) z), '[]'),
    'types', coalesce((select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from x where rtype is not null group by 1) z), '{}')) $function$;
