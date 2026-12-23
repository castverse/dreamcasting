-- 410 내 도감 책등의 포스터 조각과 천 색(12/22 David, 시안 32 B안)
-- poster_face: 포스터마다 가장 또렷한 얼굴 자리(x, y 가운데, w 폭, 모두 포스터 비율), 천 색 c, 비율 r(가로/세로). tools/poster_face.py가 채움
-- 12/22 서버 반영. 판에 쓰는 포스터 333장은 바로 넣었고, 원작 DB의 나머지는 매일 도는 poster_pick.py run이 채움
create table if not exists public.poster_face(path text primary key, x real, y real, w real, c text, r real, at timestamptz not null default now());
alter table public.poster_face enable row level security;
revoke all on public.poster_face from anon, authenticated;

create or replace function public.poster_face_todo(lim int, tok text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if tok is null or tok is distinct from (select v from ops_secret where k = 'face_tok') then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(path), '[]') from (select distinct path from
      (select regexp_replace(poster, '^.*/', '') path from ip_work where poster is not null
       union all select regexp_replace(work->>'poster', '^.*/', '') from topics where work->>'poster' like '%image.tmdb.org%' or work->>'poster' ~ '^/[A-Za-z0-9_-]+\.(jpg|png)$') q
      where path ~ '^[A-Za-z0-9_-]{8,40}\.(jpg|png)$' and not exists (select 1 from poster_face f where f.path = q.path) limit least(lim, 2000)) z);
end $$;

create or replace function public.poster_face_put(rows jsonb, tok text) returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if tok is null or tok is distinct from (select v from ops_secret where k = 'face_tok') then raise exception 'forbidden'; end if;
  insert into poster_face(path, x, y, w, c, r)
    select distinct on (path) path, x, y, w, c, r from jsonb_to_recordset(rows) z(path text, x real, y real, w real, c text, r real)
    where path ~ '^[A-Za-z0-9_-]{8,40}\.(jpg|png)$' and c ~ '^#[0-9a-f]{6}$' and r between .3 and 2
  on conflict (path) do update set x = excluded.x, y = excluded.y, w = excluded.w, c = excluded.c, r = excluded.r, at = now();
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.poster_face_todo(int, text), public.poster_face_put(jsonb, text) from public;
grant execute on function public.poster_face_todo(int, text), public.poster_face_put(jsonb, text) to anon, authenticated, service_role;

create or replace function public.arc_mine(p_rids bigint[] default '{}'::bigint[], p_cids bigint[] default '{}'::bigint[])
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with v as (select role_id rid, candidate_id cid, created_at at from votes where auth.uid() is not null and user_id = auth.uid()
      union all select role_id, candidate_id, created_at from votes_archive where auth.uid() is not null and user_id = auth.uid()
      union all select r, c, now() + o * interval '1 millisecond' from unnest(p_rids[1:200], p_cids[1:200]) with ordinality u(r, c, o) where auth.uid() is null),
  x as (select v.at, r.id rid, r.ch, r.rtype, topic_tmdb_key(t.work) k, t.id tid, t.title, t.work->>'year' y, t.work->>'poster' po, coalesce(c.person_id, case when v.cid < 0 then -v.cid end) pid
      from v join roles r on r.id = v.rid join topics t on t.id = r.topic_id left join candidates c on c.id = v.cid and c.role_id = r.id
      where coalesce(t.opens_at, now()) <= now() and coalesce(t.auto->>'status','approved') = 'approved'),
  a as (select p.id, p.name, max(x.at) at from x join people p on p.id = x.pid where p.merged_into is null and not coalesce(p.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = p.id and ps.status = 'hidden') group by 1,2),
  s as (select media || ':' || tmdb_id k, title, score, updated_at at from work_scores where auth.uid() is not null and user_id = auth.uid()),
  w as (select k, max(title) title, max(po) po, bool_or(c) cast_, max(score) score, max(at) at from
      (select k, title, po, true c, null::int score, at from x where k is not null union all select s.k, s.title, (select poster from ip_work i where i.key = s.k), false, s.score, s.at from s) q group by k),
  h as (select distinct on (coalesce(k, 't:' || tid), regexp_replace(ch, '\s+', '', 'g')) coalesce(k, 't:' || tid) k, tid, title, y, po, rid, ch, pid, at
      from x order by coalesce(k, 't:' || tid), regexp_replace(ch, '\s+', '', 'g'), at desc),
  hr as (select h.k, max(h.tid) tid, max(h.title) title, max(h.y) y, max(h.po) po, max(h.at) at,
      jsonb_agg(jsonb_build_object('id', h.rid, 'ch', h.ch, 'n', a.name, 'p', case when a.id is not null then _arc_face(a.id) end) order by h.at desc, h.rid) r
      from h left join a on a.id = h.pid group by h.k),
  sh as (select coalesce(hr.k, s.k) k, hr.tid, coalesce(hr.title, s.title) t, coalesce(hr.y, (select i.year::text from ip_work i where i.key = s.k)) y,
      coalesce(hr.po, (select i.poster from ip_work i where i.key = s.k)) p, s.score s, coalesce(hr.r, '[]'::jsonb) r, greatest(hr.at, s.at) at
      from hr full join s on s.k = hr.k)
  select jsonb_build_object('pn', (select count(*) from a), 'wn', (select count(*) from w), 'sn', (select count(*) from s),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id',id,'n',name,'p',_arc_face(id)) order by at desc) from (select * from a order by at desc limit 200) z), '[]'),
    'works', coalesce((select jsonb_agg(jsonb_build_object('k',k,'t',title,'p',po,'c',cast_,'s',score) order by at desc) from (select * from w order by at desc limit 200) z), '[]'),
    'types', coalesce((select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from x where rtype is not null group by 1) z), '{}'),
    'shelf', coalesce((select jsonb_agg(jsonb_build_object('k',k,'tid',tid,'t',t,'y',y,'p',p,'s',s,'r',r,'f',(select jsonb_strip_nulls(jsonb_build_object('x',f.x,'y',f.y,'w',f.w,'c',f.c,'r',f.r)) from poster_face f where f.path = regexp_replace(p, '^.*/', ''))) order by at desc, k) from (select * from sh order by at desc, k limit 200) z), '[]')) $function$;
