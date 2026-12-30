select cron.alter_job((select jobid from cron.job where jobname = 'dc-voicescan'), schedule := '25,35,45,55 16 * * *');
select cron.alter_job((select jobid from cron.job where jobname = 'dc-prodgen-daily'), schedule := '37 22 * * *');
select cron.alter_job((select jobid from cron.job where jobname = 'dc-ingest-credits'), schedule := '9 * * * *');
