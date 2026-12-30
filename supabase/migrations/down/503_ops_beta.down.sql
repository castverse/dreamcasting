-- 503 되돌리기. 기록 표(ops_load, ops_device)는 남김. admin.html도 함께 되돌릴 것
do $do$
declare s text := pg_get_functiondef('public._job_fill(integer)'::regprocedure);
begin
  execute replace(s, '  perform _job_try(''load'', ''select public.ops_load_sample()'');
', '');
end $do$;
drop function if exists public.ops_load_view(), public.ops_load_sys(jsonb), public.ops_load_sample(), public._ops_load_state(), public.ops_cf_set(bigint, boolean), public.ops_today(), public.ops_inflow(integer), public._ops_own(), public.ops_device_mark(text);
