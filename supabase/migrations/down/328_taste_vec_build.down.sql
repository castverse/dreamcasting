-- 328 되돌리기: cron과 함수만 지움. 이미 만든 벡터와 model_run 줄은 남김(필요하면 entity_vec.hidden=true로 숨김)
-- 실행 전: select backup_table('model_run'); entity_vec 백업은 down/286 안내처럼 벡터 열을 실수 배열로 바꿔 복사
begin;
select cron.unschedule('dc-taste-vec') where exists (select 1 from cron.job where jobname = 'dc-taste-vec');
drop function if exists public.taste_vec_build();
commit;
