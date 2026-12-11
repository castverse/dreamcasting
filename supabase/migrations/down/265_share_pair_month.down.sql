-- 265 되돌리기: 새 함수 두 개를 지우고 share_answer를 261 정의로(261 파일의 share_answer 부분을 다시 실행)
drop function if exists public.share_pair(bigint);
drop function if exists public.my_month_card(text);
-- 이어서 supabase/migrations/261_share_land.sql의 create or replace function public.share_answer ... 부분 실행
