-- 440 되돌리기: 옛 작업의 켜짐 상태를 저장해 둔 그대로 되살림(묶음 작업까지 되돌리려면 이어서 down/438)
select cron.alter_job(j.jobid, active := b.active) from cron.job j join backup.cron_job_20261223 b on b.jobid = j.jobid where j.active is distinct from b.active;
