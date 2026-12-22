-- 되돌리면 화면(src/live_arc.js)도 함께 되돌릴 것. 예전 정의는 380(arc_people, _arc_meta_calc, arc_meta_refresh)
select cron.unschedule('dc-arc-sort-ask');
select cron.unschedule('dc-arc-sort-take');
drop function if exists public.arc_people(text, text, int, int, bigint[], bigint[], bigint[]);
create or replace function public._arc_meta_calc() returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with w as (select year, lang from ip_work where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)),
  p as (select _arc_ini(p.name) i, p.region from people p where p.merged_into is null and not coalesce(p.blocked, false)
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
        and exists (select 1 from ip_cast c where c.tmdb_person = p.tmdb_id and c.profile is not null)),
  r as (select rtype from _arc_role_v)
  select jsonb_build_object('works', (select count(*) from w), 'people', (select count(*) from p), 'roles', (select count(*) from r),
    'years', (select jsonb_agg(jsonb_build_array(year, n) order by year) from (select year, count(*) n from w group by 1) a),
    'inis', (select jsonb_object_agg(i, n) from (select i, count(*) n from p group by 1) b),
    'types', (select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from r where rtype is not null group by 1) c)) $function$;
create or replace function public.arc_meta_refresh() returns void language sql security definer set search_path to 'public' as $function$
  insert into arc_cache(k, v, at) values ('meta', _arc_meta_calc(), now()) on conflict (k) do update set v = excluded.v, at = excluded.at $function$;
create or replace function public.arc_people(p_ini text, p_sort text default 'name', p_lim int default 30, p_off int default 0) returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with p as materialized (select p.id, p.name, p.region, p.pop, p.tmdb_id from people p where p.merged_into is null and not coalesce(p.blocked, false) and _arc_ini(p.name) = p_ini
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
        and exists (select 1 from ip_cast c where c.tmdb_person = p.tmdb_id and c.profile is not null)),
  z as (select *, row_number() over (order by (region = 'kr') desc nulls last, case when p_sort = 'pop' then pop end desc nulls last, name collate "C", id) o from p order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0))
  select jsonb_build_object('n', (select count(*) from p), 'items', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'n', z.name, 'p', _arc_face(z.id), 'w', k.title) order by z.o)
    from z left join lateral (select w.title from ip_cast c join ip_work w on w.key = c.key where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres)
      order by (c.ord <= 4) desc nulls last, (w.lang = 'ko' and z.region = 'kr') desc, w.pop desc nulls last limit 1) k on true), '[]')) $function$;
grant execute on function public.arc_people(text, text, int, int) to anon, authenticated, service_role;
drop function if exists public.arc_sort_ask();
drop function if exists public.arc_sort_take();
drop function if exists public._arc_ppl_x_calc();
drop table if exists public.arc_ppl_x, public.arc_sort_req, public.arc_sort_name;
select arc_meta_refresh();
