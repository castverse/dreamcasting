-- 작품 도감: 모든 해를 한 줄로 이어 보여 주려고 해마다 몇 편인지(장르별) 먼저 받음(12/22 David). 읽기만 함
-- 거르는 조건은 arc_works와 같게 유지할 것. 해 범위는 _arc_meta_calc의 years와 같음
create or replace function public.arc_year_counts(p_genre text default null) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_array(year, n) order by year), '[]') from (
    select year, count(*) n from ip_work
    where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)
      and (coalesce(p_genre, '') = '' or genres && _arc_gen(p_genre))
    group by year) a $$;
revoke all on function public.arc_year_counts(text) from public;
grant execute on function public.arc_year_counts(text) to anon, authenticated, service_role;
