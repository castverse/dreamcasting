-- 366 되돌리기: vs_pair를 예전 계산(_vs_pair_live)으로 돌리고 미리 계산 표와 cron을 멈춤
do $$ begin
  execute replace(pg_get_functiondef('public._vs_pair_live(text,text,bigint[])'::regprocedure), 'FUNCTION public._vs_pair_live(', 'FUNCTION public.vs_pair(');
end $$;
select cron.unschedule('dc-vs-pool') where exists (select 1 from cron.job where jobname = 'dc-vs-pool');
truncate public.vs_pair_pool;
