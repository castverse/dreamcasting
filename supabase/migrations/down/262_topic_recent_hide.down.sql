-- 262 되돌리기: 함수만 지움. 이미 숨긴 판은 auto.hide.prev_status, prev_opens_at, prev_closes_at으로 되살림(운영자 확인 뒤)
drop function if exists public.topic_recent_hide(text, jsonb);
