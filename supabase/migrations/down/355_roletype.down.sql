drop function if exists public.roletype_put(jsonb, text);
drop function if exists public.roletype_todo(int);
drop table if exists public.role_type_try;
-- roles.rtype 값은 role_type_try.code로 되돌릴 대상 확인 후 update roles set rtype=null where id in (select role_id from role_type_try where code ~ '^[WC][LD][MP][GA]$');
