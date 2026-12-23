-- 438 되돌리기: 새 묶음 작업을 끄고 옛 작업을 저장해 둔 그대로 되살림
select cron.alter_job(jobid, active := false) from cron.job where jobname like 'dc-m-%';
select cron.alter_job(j.jobid, schedule := b.schedule, command := b.command, active := b.active)
  from cron.job j join backup.cron_job_20261223 b on b.jobid = j.jobid;
-- 함수(_cron_call, _job_*)와 고친 정의(yt_targets, signal_targets, film_refresh_kick, ott_draft_kick, _rolecard_wake, _buddy_wake, health_check)는 남겨도 해가 없음.
-- 이 정의들은 옛 작업과도 맞음. ingest 함수가 signal_targets를 부르므로 signal_targets는 지우지 말 것
