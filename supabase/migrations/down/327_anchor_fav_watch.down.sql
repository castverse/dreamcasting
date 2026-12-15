-- 327 되돌리기
drop view if exists mart.watch_want_weekly;
delete from mart.catalog where name='watch_want_weekly';
drop function if exists public.watch_want_set(text,text,jsonb);
drop function if exists public.fav_set(text,text,text,boolean,boolean);
drop function if exists public.fav_list();
-- 표(user_fav, watch_want)는 지우지 않고 남김. guest_forget은 326 이전 정의로 되돌릴 것(watch_want 줄만 뺌)
