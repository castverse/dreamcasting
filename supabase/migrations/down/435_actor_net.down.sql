-- 435 되돌리기: 칸 지도 읽기와 자리 계산을 다시 켬. amap_build는 433 파일의 정의를 다시 실행(w, mj 칸은 남아도 됨)
drop function if exists public.amap_net(bigint);
drop function if exists public.amap_path(bigint, bigint);
drop function if exists public._amap_hid();
drop view if exists public.amap_e;
grant execute on function public.amap_view(bigint, int, int) to anon, authenticated;
select cron.alter_job(jobid, active := true) from cron.job where jobname = 'dc-amap-kick';
