-- 443(서버에는 442_cron_isolate라는 이름으로 반영됨) 되돌리기: 438의 _job_cands, _job_fill, _job_health 정의를 다시 실행하고 일정과 명령을 되돌림
select cron.alter_job(jobid, schedule := '2-58/4 17-18 * * 0') from cron.job where jobname = 'dc-m-cands';
select cron.alter_job(jobid, command := 'select public._taste_pop_cut_refresh(); select public.dc_vs_rate()') from cron.job where jobname = 'dc-m-scores';
