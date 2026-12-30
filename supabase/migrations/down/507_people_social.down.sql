-- 먼저 down/508을 실행한 뒤. 표는 지우지 않고 함수만 거둠
drop function if exists public.people_social_put(jsonb);
drop function if exists public.people_social_todo(integer, bigint[]);
