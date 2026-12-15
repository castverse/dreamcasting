-- 330 흑백 판별 다시 하기(12/15 David: 흑백 사진이 아직 올라옴)
-- 예전 판별(HSV 채도)은 따뜻한 톤 흑백 사진(송강)을 컬러로 봤음. 새 판별(Lab 색차, 단색 톤 제거)로 이미 본 사진도 다시 보도록 p_all 추가
drop function if exists public.photo_bw_todo(int);
drop function if exists public.photo_bw_todo(int, boolean);
create or replace function public.photo_bw_todo(lim int default 300, p_all boolean default false, p_off int default 0)
returns table(name text, tmdb_id bigint, url text)
language sql stable security definer set search_path to 'public' as $function$
  with c as (
    select distinct p.name, p.tmdb_id from candidates cd join people p on p.id = cd.person_id where cd.in_set and p.tmdb_id is not null
    union select p.name, p.tmdb_id from fl_price f join people p on p.id = f.person_id where p.tmdb_id is not null
    union select p.name, p.tmdb_id from fan_follows ff join people p on p.id = ff.person_id where p.tmdb_id is not null
    union select am.name, am.tmdb_id from actor_meta am where am.ok and am.tmdb_id is not null),
  u as (select c.name, max(c.tmdb_id) tmdb_id, max(coalesce(case when am.photo like '/%' then 'https://image.tmdb.org/t/p/w185' || am.photo end, tc.url)) url, max(am.note) note
        from c left join actor_meta am on am.name = c.name and am.ok left join tmdb_cache tc on tc.k = 'p:' || c.name group by c.name)
  select u.name, u.tmdb_id, u.url from u left join photo_bw b on b.name = u.name
  where u.url like 'https://image.tmdb.org/%' and coalesce(u.note, '') not like '%흑백 유지%'
    and (p_all or b.name is null or b.url is distinct from regexp_replace(u.url, '/t/p/[a-z0-9]+/', '/t/p/w185/'))
  order by u.name
  limit lim offset greatest(coalesce(p_off, 0), 0)
$function$;
grant execute on function public.photo_bw_todo(int, boolean, int) to anon, authenticated;
