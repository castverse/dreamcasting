-- 한국 배우 수상 기록(함수 awards, 한국어 위키백과)을 날마다 200명씩 다시 읽음. 25일 지난 사람만 읽으므로 약 한 달에 한 바퀴
-- 기존 묶음 dc-m-pageviews의 20:37 UTC 조각에 더함(docs/rules/2026-12-23-cron-merge.md)
select cron.alter_job((select jobid from cron.job where jobname = 'dc-m-pageviews'), command := $c$select case when extract(minute from now()) >= 37 then public._cron_call('pageviews', '{"days":3}') when extract(dow from now() at time zone 'UTC') = 0 then public._cron_call('pageviews', '{"targets":true}') end;
select case when extract(minute from now()) >= 37 then public._cron_call('awards', '{"n":200}'::jsonb, 140000) end$c$);
