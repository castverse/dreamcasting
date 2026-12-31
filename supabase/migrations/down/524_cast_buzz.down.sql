-- 멈추기만: update app_config set v = v || '{"on":false}' where k = 'cast_buzz'; 표와 기록은 남겨 둠
select cron.alter_job((select jobid from cron.job where jobname = 'dc-scout'), command := $c$select public._cron_call('scout')$c$);
update app_config set v = v || '{"on":false}' where k = 'cast_buzz';
drop function if exists public.cast_buzz_list(int), public.cast_buzz_add(jsonb);
