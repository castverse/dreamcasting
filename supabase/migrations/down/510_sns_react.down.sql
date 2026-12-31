-- 510 되돌리기. 먼저 끄기만 하려면: update app_config set v = v || '{"on":false}' where k = 'sns_react';
do $do$
declare d text := pg_get_functiondef('public._job_sns(integer,integer)'::regprocedure); t text := pg_get_functiondef('public.ops_today()'::regprocedure);
begin
  execute regexp_replace(d, '  if p_h = 1 and p_m / 10 = 4 and exists[^\n]*\n', '');
  execute regexp_replace(t, '    ''react'', \(select[^\n]*\n', '');
end $do$;
drop function if exists public.admin_react_run(), public.admin_react_acct(bigint,text), public.admin_react_set(bigint,text,text,text,text), public.admin_react_list(), public.sns_react_put(jsonb), public.sns_react_src(), public._sns_react_live(public.sns_react);
-- 기록(sns_acct, sns_react)은 남김. 지우려면 David 확인 뒤 표 두 개를 drop
delete from public.app_config where k = 'sns_react';
