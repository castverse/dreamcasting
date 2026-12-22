update app_config set v = '{"on":false}' where k = 'arc_kr';
select cron.unschedule(jobname) from cron.job where jobname in ('dc-arc-kr-tv', 'dc-arc-kr-movie', 'dc-arc-kr-people');
drop function if exists public.arc_kr_kick(text);
