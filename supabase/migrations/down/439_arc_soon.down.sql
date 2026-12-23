-- 439 되돌리기. 새로 넣은 작품은 지우지 않음(내년 작품은 예전 조건에서 도감에 나오지 않음)
select cron.unschedule(jobid) from cron.job where jobname = 'dc-arc-soon';
create or replace function public.arc_year_counts(p_genre text default null::text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_array(year, n) order by year), '[]') from (
    select year, count(*) n from ip_work
    where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)
      and (coalesce(p_genre, '') = '' or genres && _arc_gen(p_genre))
    group by year) a $$;
create or replace function public.arc_works(p_year integer, p_genre text default null::text, p_lim integer default 30, p_off integer default 0) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with w as (select key, title, year, poster, lang, pop from ip_work where year = p_year and poster is not null and not _arc_skip(genres) and (coalesce(p_genre,'') = '' or genres && _arc_gen(p_genre)))
  select jsonb_build_object('n', (select count(*) from w), 'items', coalesce((select jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster) order by o) from
    (select *, row_number() over (order by (lang = 'ko') desc, pop desc nulls last, key) o from w order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0)) z), '[]')) $$;
do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('_arc_meta_calc', $a$select year, lang from ip_work where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)$a$, $b$select year, lang from _arc_work_v$b$),
    -- 배우 도감의 "최근 작품"과 대표작에 아직 공개되지 않은 작품이 나오지 않게
    ('_arc_ppl_x_calc', $a$from c where year <= extract(year from now())::int order by id$a$, $b$from c where year <= extract(year from now())::int and not exists (select 1 from _arc_soon_v v where v.key = c.key and v.soon) order by id$b$),
    ('arc_people', $a$where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres)$a$, $b$where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres) and not exists (select 1 from _arc_soon_v v where v.key = w.key and v.soon)$b$),
    ('arc_find', $a$jsonb_agg(jsonb_build_object('k',key,'t',title,'y',year,'p',poster) order by ex desc, pop desc nulls last) into w$a$, $b$jsonb_agg(jsonb_build_object('k',key,'t',title,'y',year,'p',poster) || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by ex desc, pop desc nulls last) into w$b$),
    ('arc_find', $a$and poster is not null order by (s_n = n)$a$, $b$and (poster is not null or exists (select 1 from arc_soon a where a.key = ip_work.key and not a.hide)) order by (s_n = n)$b$),
    ('rate_work', $a$if yr is not null and yr > extract(year from now())::int then$a$, $b$if (yr is not null and yr > extract(year from now())::int) or exists (select 1 from _arc_soon_v v where v.key = med || ':' || tid and v.soon) then$b$)
  ) x(f, a, b) loop
    select pg_get_functiondef(oid) into strict d from pg_proc where pronamespace = 'public'::regnamespace and proname = r.f;
    if (length(d) - length(replace(d, r.b, ''))) / length(r.b) <> 1 then raise exception '바꿀 줄을 찾지 못함: %', r.f; end if;
    execute replace(d, r.b, r.a);
  end loop;
end $do$;
select arc_meta_refresh();
drop function if exists arc_soon_get(text), arc_soon_put(jsonb, jsonb), _arc_leads(text);
drop view if exists _arc_work_v, _arc_soon_v;
-- 표 arc_soon은 손으로 적은 공개일이 있어 남겨 둠
