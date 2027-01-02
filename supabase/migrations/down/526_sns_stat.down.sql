-- 기록(sns_stat, sns_acct_day, sns_exp)은 지우지 않고 남김
do $do$ begin execute replace(pg_get_functiondef('public._job_sns(integer,integer)'::regprocedure), $q$c->>'stat' is distinct from 'false'$q$, 'false'); end $do$;
do $do$ declare n text; begin
  n := replace(pg_get_functiondef('public._ops_inflow(integer)'::regprocedure), 'FUNCTION public._ops_inflow(', 'FUNCTION public.ops_inflow(');
  execute replace(n, E'\nbegin\n', E'\nbegin\n  perform op_check();\n');
end $do$;
drop function if exists public.admin_sns_perf(), public.sns_perf_src(), public.sns_inflow_once(), public.sns_ab_new(text, text, text, text, text, int), public.sns_ab_tag(bigint, bigint, text), public.sns_ab_end(bigint, text, text), public._sns_perf(jsonb), public._ab_judge(jsonb, int), public._ops_inflow(integer);
