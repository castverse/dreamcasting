-- 433 되돌리기. 표 세 개는 모두 다른 표에서 다시 만들 수 있는 계산 결과임
select cron.unschedule(jobname) from cron.job where jobname in ('dc-amap-build', 'dc-amap-kick');
drop function if exists public.amap_pair(bigint, bigint), public.amap_view(bigint, int, int), public.amap_kick(int), public.amap_put(jsonb), public.amap_src(int, int), public.amap_build(), public._amap_works(bigint[]), public._amap_i(int, int), public._amap_ok(bigint);
drop table if exists public.actor_map, public.amap_tie, public.amap_node;
