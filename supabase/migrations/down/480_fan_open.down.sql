-- 480 되돌리기: 예약에서 빼고 데이터 세트 등록을 지움. fan_role_fill의 바뀐 줄만 고치기는 해가 없어 그대로 둠
select cron.alter_job((select jobid from cron.job where jobname = 'dc-m-scores'),
  command := $c$select public._job_try('pop_cut', 'select public._taste_pop_cut_refresh()'); select public._job_try('vs_rate', 'select public.dc_vs_rate()')$c$);
delete from mart.catalog where name in ('fan_role_pref', 'fan_role_love');
drop view if exists mart.fan_role_pref, mart.fan_role_love;
