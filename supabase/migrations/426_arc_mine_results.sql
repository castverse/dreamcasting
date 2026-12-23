-- 426 내 도감에 남는 결과(12/23 David, 시안 37 A안): arc_mine shelf에 배역별 적중(h, 발표 며칠 전)과 함께한 팬 수(f), 아직 고르지 않은 배역(q)을 더함
-- f는 내가 고른 배역에서 같은 배우를 고른 다른 계정 수만(T1). 누구인지, 다른 배우의 수, 비율은 주지 않음. 비로그인은 배역 번호를 마음대로 넣어 득표를 긁을 수 있어 f와 h를 주지 않음
-- q: o 지금 고를 수 있음, g 판, w 원작 배우 그대로를 고른 배역
create index if not exists votes_archive_role_cand on public.votes_archive (role_id, candidate_id);
create or replace function public.arc_mine(p_rids bigint[] default '{}'::bigint[], p_cids bigint[] default '{}'::bigint[])
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with v as (select role_id rid, candidate_id cid, created_at at from votes where auth.uid() is not null and user_id = auth.uid()
      union all select role_id, candidate_id, created_at from votes_archive where auth.uid() is not null and user_id = auth.uid()
      union all select r, c, now() + o * interval '1 millisecond' from unnest(p_rids[1:200], p_cids[1:200]) with ordinality u(r, c, o) where auth.uid() is null and c <> -r),
  kp as (select role_id rid from role_keep where auth.uid() is not null and user_id = auth.uid()
      union select r from unnest(p_rids[1:200], p_cids[1:200]) u(r, c) where auth.uid() is null and c = -r),
  x as (select v.at, v.cid, r.id rid, r.ch, r.rtype, topic_tmdb_key(t.work) k, t.id tid, t.title, t.work->>'year' y, t.work->>'poster' po, coalesce(c.person_id, case when v.cid < 0 then -v.cid end) pid
      from v join roles r on r.id = v.rid join topics t on t.id = r.topic_id left join candidates c on c.id = v.cid and c.role_id = r.id
      where coalesce(t.opens_at, now()) <= now() and coalesce(t.auto->>'status','approved') = 'approved'),
  a as (select p.id, p.name, max(x.at) at from x join people p on p.id = x.pid where p.merged_into is null and not coalesce(p.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = p.id and ps.status = 'hidden') group by 1,2),
  s as (select media || ':' || tmdb_id k, title, score, updated_at at from work_scores where auth.uid() is not null and user_id = auth.uid()),
  w as (select k, max(title) title, max(po) po, bool_or(c) cast_, max(score) score, max(at) at from
      (select k, title, po, true c, null::int score, at from x where k is not null union all select s.k, s.title, (select poster from ip_work i where i.key = s.k), false, s.score, s.at from s) q group by k),
  h as (select distinct on (coalesce(k, 't:' || tid), regexp_replace(ch, '\s+', '', 'g')) coalesce(k, 't:' || tid) k, tid, title, y, po, rid, ch, pid, cid, at
      from x order by coalesce(k, 't:' || tid), regexp_replace(ch, '\s+', '', 'g'), at desc),
  hr as (select h.k, max(h.tid) tid, max(h.title) title, max(h.y) y, max(h.po) po, max(h.at) at,
      jsonb_agg(jsonb_build_object('id', h.rid, 'ch', h.ch, 'n', a.name, 'p', case when a.id is not null then _arc_face(a.id) end,
        'h', (select floor(extract(epoch from (c.ann_at - h.at)) / 86400)::int from cast_reveal c join candidates k on k.id = h.cid where auth.uid() is not null and c.role_id = h.rid and cs_norm(k.name) = cs_norm(c.name) and h.at < c.ann_at),
        'f', case when auth.uid() is not null then (select count(distinct o.user_id) from (select user_id from votes where role_id = h.rid and candidate_id = h.cid and not coalesce(by_agent, false)
             union all select user_id from votes_archive where role_id = h.rid and candidate_id = h.cid) o join profiles p on p.id = o.user_id where o.user_id <> auth.uid() and p.test_tag is null) end) order by h.at desc, h.rid) r
      from h left join a on a.id = h.pid group by h.k),
  rs as (select distinct on (tp.k, regexp_replace(r.ch, '\s+', '', 'g')) tp.k, t.id tid, r.id rid, r.ch, r.pos, r.orig, r.orig_pid, r.id in (select rid from kp) w,
      t.closed_at is null and t.opens_at <= now() and now() < t.closes_at and r.stage in ('dream','rumor') o
      from (select distinct coalesce(k, 't:' || tid) k, tid from x) tp join topics t on t.id = tp.tid join roles r on r.topic_id = t.id
      where r.slot is not null and r.kind = 'actor' and not exists (select 1 from h where h.k = tp.k and regexp_replace(h.ch, '\s+', '', 'g') = regexp_replace(r.ch, '\s+', '', 'g'))
      order by tp.k, regexp_replace(r.ch, '\s+', '', 'g'), (r.id in (select rid from kp)) desc, 9 desc, r.id desc),
  rq as (select k, jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', rid, 'ch', ch, 'g', tid, 'o', o, 'w', case when w then true end, 'n', case when w then orig end, 'p', case when w and orig_pid is not null then _arc_face(orig_pid) end)) order by o desc, pos, rid) q from rs group by k),
  sh as (select coalesce(hr.k, s.k) k, hr.tid, coalesce(hr.title, s.title) t, coalesce(hr.y, (select i.year::text from ip_work i where i.key = s.k)) y,
      coalesce(hr.po, (select i.poster from ip_work i where i.key = s.k)) p, s.score s, coalesce(hr.r, '[]'::jsonb) r, coalesce((select q from rq where rq.k = hr.k), '[]'::jsonb) q, greatest(hr.at, s.at) at
      from hr full join s on s.k = hr.k)
  select jsonb_build_object('pn', (select count(*) from a), 'wn', (select count(*) from w), 'sn', (select count(*) from s),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id',id,'n',name,'p',_arc_face(id)) order by at desc) from (select * from a order by at desc limit 200) z), '[]'),
    'works', coalesce((select jsonb_agg(jsonb_build_object('k',k,'t',title,'p',po,'c',cast_,'s',score) order by at desc) from (select * from w order by at desc limit 200) z), '[]'),
    'types', coalesce((select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from x where rtype is not null group by 1) z), '{}'),
    'shelf', coalesce((select jsonb_agg(jsonb_build_object('k',k,'tid',tid,'t',t,'y',y,'p',p,'s',s,'r',r,'q',q,'f',(select jsonb_strip_nulls(jsonb_build_object('x',f.x,'y',f.y,'w',f.w,'c',f.c,'r',f.r)) from poster_face f where f.path = regexp_replace(p, '^.*/', ''))) order by at desc, k) from (select * from sh order by at desc, k limit 200) z), '[]')) $function$;
