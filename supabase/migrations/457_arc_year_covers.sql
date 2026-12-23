-- 작품 도감 연도 막대(12/23 David, B안): 해마다 맨 앞 작품 하나. 막대를 밀 때 한 해에 표지 한 장씩 지나가게. 읽기만 함
-- 거르는 조건과 순서는 arc_works와 같게 유지할 것(첫 작품이 서로 달라지면 손을 뗄 때 표지가 바뀌어 보임)
create or replace function public.arc_year_covers(p_genre text default null::text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster)
      || case when soon then jsonb_build_object('s', line) else '{}'::jsonb end
      || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by year), '[]') from
    (select distinct on (year) * from _arc_work_v where coalesce(p_genre, '') = '' or genres && _arc_gen(p_genre)
      order by year, soon, case when soon then ord end, (lang = 'ko') desc, pop desc nulls last, key) z $$;
revoke all on function public.arc_year_covers(text) from public;
grant execute on function public.arc_year_covers(text) to anon, authenticated, service_role;
