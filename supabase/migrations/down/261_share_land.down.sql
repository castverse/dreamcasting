-- 261 되돌리기: 새 함수 세 개만 지움(표와 기존 기록은 그대로, notices kind share 알림도 남김)
drop function if exists public.share_land(bigint, text, bigint);
drop function if exists public.share_answer(text, bigint, bigint, text);
drop function if exists public.admin_share_funnel(int);
