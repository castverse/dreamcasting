-- 257 되돌리기: 옛 my_taste()를 지우기 전 서버 정의 그대로 다시 만듦(12/10 pg_get_functiondef 기준)
CREATE OR REPLACE FUNCTION public.my_taste()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when auth.uid() is null then null else taste_profile(auth.uid()) end $function$;
grant execute on function public.my_taste() to anon, authenticated, service_role;
