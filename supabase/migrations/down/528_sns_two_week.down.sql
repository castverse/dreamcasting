do $do$ begin execute (select def from backup.fndefs_20270102_sns where proname = '_job_sns'); end $do$;
select cron.alter_job((select jobid from cron.job where jobname = 'dc-newsfeed'), schedule := '13 23,3,10 * * *');
-- sns_hot, sns_hot_mark, 표 sns_hot_seen은 아무도 부르지 않으면 그대로 두어도 됨
