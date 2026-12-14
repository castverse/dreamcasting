update app_config set v='{"on":false}' where k='dna_taste';
select cron.unschedule('dc-taste-import-on');
delete from user_taste_src where src='dna' and at >= '2026-12-14';  -- 백업 backup.user_taste_src_20261214* 에서 되살릴 수 있음
select cron.unschedule('dc-device-meta-on');
