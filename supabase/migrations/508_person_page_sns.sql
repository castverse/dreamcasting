-- 배우 페이지가 확인된 인스타그램과 X만 돌려주게(people_social status ok), 매일 20:37 UTC에 새로 들어온 사람 150명씩 확인
do $do$
declare d text := pg_get_functiondef('public.person_page(bigint)'::regprocedure); a text := $a$'ig', p.ig,$a$;
begin
  if length(d) - length(replace(d, a, '')) <> length(a) then raise exception 'person_page가 예상과 다름'; end if;
  execute replace(d, a, $b$'ig', (select s.handle from people_social s where s.person_id = p.id and s.net = 'ig' and s.status = 'ok'), 'x', (select s.handle from people_social s where s.person_id = p.id and s.net = 'x' and s.status = 'ok'),$b$);
end $do$;
select cron.alter_job((select jobid from cron.job where jobname = 'dc-m-pageviews'), command := (select command from cron.job where jobname = 'dc-m-pageviews') || $c$;
select case when extract(minute from now()) >= 37 then public._cron_call('socials', '{"n":150}'::jsonb, 140000) end$c$)
where (select command from cron.job where jobname = 'dc-m-pageviews') not like '%socials%';
