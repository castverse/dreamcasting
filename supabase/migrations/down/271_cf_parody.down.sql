-- 되돌리기
drop function if exists public.cf_parody_put(jsonb,text);
drop function if exists public.cf_parody_todo(int);
drop function if exists public.cf_parody_get(text);
-- 표 cf_parody는 숨김(hidden)으로만 관리, 지우지 않음
