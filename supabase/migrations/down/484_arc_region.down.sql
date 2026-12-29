-- 484 되돌리기: 함수 셋만 예전 정의로. 뷰의 region 칸은 남아도 영향 없음
create or replace function public.arc_works(p_year integer, p_genre text default null::text, p_lim integer default 30, p_off integer default 0)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with w as materialized (select * from _arc_work_v where year = p_year and (coalesce(p_genre,'') = '' or genres && _arc_gen(p_genre)))
  select jsonb_build_object('n', (select count(*) from w), 'items', coalesce((select jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster)
      || case when soon then jsonb_build_object('s', line) else '{}'::jsonb end
      || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by o) from
    (select *, row_number() over (order by soon, case when soon then ord end, (lang = 'ko') desc, pop desc nulls last, key) o from w order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0)) z), '[]')) $function$;

create or replace function public.arc_year_counts(p_genre text default null::text)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_array(year, n) order by year), '[]') from (
    select year, count(*) n from _arc_work_v where (coalesce(p_genre,'') = '' or genres && _arc_gen(p_genre)) group by year) a $function$;

create or replace function public.arc_year_covers(p_genre text default null::text)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster)
      || case when soon then jsonb_build_object('s', line) else '{}'::jsonb end
      || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by year), '[]') from
    (select distinct on (year) * from _arc_work_v where (coalesce(p_genre,'') = '' or genres && _arc_gen(p_genre))
      order by year, soon, case when soon then ord end, (lang = 'ko') desc, pop desc nulls last, key) z $function$;
