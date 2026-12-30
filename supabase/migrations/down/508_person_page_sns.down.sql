-- 배우 페이지를 예전 people.ig로 되돌림. 표 people_social은 남겨 둠
do $do$
declare d text := pg_get_functiondef('public.person_page(bigint)'::regprocedure);
begin
  execute replace(d, $b$'ig', (select s.handle from people_social s where s.person_id = p.id and s.net = 'ig' and s.status = 'ok'), 'x', (select s.handle from people_social s where s.person_id = p.id and s.net = 'x' and s.status = 'ok'),$b$, $a$'ig', p.ig,$a$);
end $do$;
select cron.alter_job((select jobid from cron.job where jobname = 'dc-m-pageviews'), command := replace((select command from cron.job where jobname = 'dc-m-pageviews'), $c$;
select case when extract(minute from now()) >= 37 then public._cron_call('socials', '{"n":150}'::jsonb, 140000) end$c$, ''));
