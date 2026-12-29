-- 작품 도감 권역(12/29 David): p_genre에 '장르|권역'을 받음(예 '드라마|kr', '|jp'). 권역 없는 예전 값도 그대로.
-- 권역은 원작 언어로 나누고, 영어 대사라도 첫 제작 국가가 한국이면 한국. 홍콩과 대만은 중국(cn)에 함께
create or replace view public._arc_work_v as
 select w.key, w.title, w.year, w.poster, w.lang, w.pop, w.genres, coalesce(s.soon, false) as soon, s.ord, s.line,
        case when w.lang = 'ko' or w.countries[1] = 'KR' then 'kr' when w.lang in ('zh','cn') then 'cn' when w.lang = 'ja' then 'jp' when w.lang = 'en' then 'en' else 'etc' end as region
   from ip_work w left join _arc_soon_v s on s.key = w.key
  where w.year >= 1950 and w.year <= extract(year from (now() at time zone 'Asia/Seoul'))::integer + 1 and not _arc_skip(w.genres)
    and case when s.key is null then w.poster is not null and w.year <= extract(year from (now() at time zone 'Asia/Seoul'))::integer else not s.hide end;

create or replace function public.arc_works(p_year integer, p_genre text default null::text, p_lim integer default 30, p_off integer default 0)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with w as materialized (select * from _arc_work_v where year = p_year and (split_part(coalesce(p_genre,''),'|',1) = '' or genres && _arc_gen(split_part(p_genre,'|',1))) and (split_part(coalesce(p_genre,''),'|',2) = '' or region = split_part(p_genre,'|',2)))
  select jsonb_build_object('n', (select count(*) from w), 'items', coalesce((select jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster)
      || case when soon then jsonb_build_object('s', line) else '{}'::jsonb end
      || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by o) from
    (select *, row_number() over (order by soon, case when soon then ord end, (lang = 'ko') desc, pop desc nulls last, key) o from w order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0)) z), '[]')) $function$;

create or replace function public.arc_year_counts(p_genre text default null::text)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_array(year, n) order by year), '[]') from (
    select year, count(*) n from _arc_work_v where (split_part(coalesce(p_genre,''),'|',1) = '' or genres && _arc_gen(split_part(p_genre,'|',1))) and (split_part(coalesce(p_genre,''),'|',2) = '' or region = split_part(p_genre,'|',2)) group by year) a $function$;

create or replace function public.arc_year_covers(p_genre text default null::text)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster)
      || case when soon then jsonb_build_object('s', line) else '{}'::jsonb end
      || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by year), '[]') from
    (select distinct on (year) * from _arc_work_v where (split_part(coalesce(p_genre,''),'|',1) = '' or genres && _arc_gen(split_part(p_genre,'|',1))) and (split_part(coalesce(p_genre,''),'|',2) = '' or region = split_part(p_genre,'|',2))
      order by year, soon, case when soon then ord end, (lang = 'ko') desc, pop desc nulls last, key) z $function$;
