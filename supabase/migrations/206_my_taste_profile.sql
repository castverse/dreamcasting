-- 12/7 QA: my_taste()와 my_taste(lim int default 3)가 같이 있어 인자 없이 부르면 "function my_taste() is not unique" 오류(남의 페이지 열 때 내 취향 비교가 비어 있었음).
-- 옛 함수와 같은 일을 하는 이름을 따로 두고 클라이언트(live_ext.js user_page)는 이 이름을 부름. 옛 my_taste()는 지우지 않고 남겨 둠(지우려면 David 확인)
create or replace function public.my_taste_profile() returns jsonb language sql stable security definer set search_path to 'public' as $f$ select case when auth.uid() is null then null else taste_profile(auth.uid()) end $f$;
grant execute on function public.my_taste_profile() to anon, authenticated;
