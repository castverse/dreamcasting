-- 348 되돌리기: 함수 3개를 지우고 스위치를 끔(줄은 남김). rec_exposure는 기록이 있으면 지우지 않고 표, 인덱스, 시퀀스 이름을 함께 바꿔 남김(삭제는 C 사업)
-- 실행 전: select backup_table('app_config'); 기록이 있으면 select backup_table('rec_exposure');
-- cron을 등록했다면 먼저: select cron.unschedule('dc-rec-eval'); select cron.unschedule('dc-rec-exp-purge');
begin;
update public.app_config set v = jsonb_set(v, '{on}', 'false') where k = 'taste_rec_eval';
drop function if exists public.taste_rec_log(uuid, bigint, integer, text);
drop function if exists public.taste_rec_eval(integer, integer);
drop function if exists public.rec_exposure_purge();
do $$
declare sfx text := to_char(now(), 'YYYYMMDD_HH24MISS');
begin
  if to_regclass('public.rec_exposure') is not null then
    if exists (select 1 from public.rec_exposure limit 1) then
      execute format('alter table public.rec_exposure rename to %I', 'rec_exposure_off_' || sfx);
      execute format('alter index public.rec_exposure_pkey rename to %I', 'rec_exposure_off_' || sfx || '_pkey');
      execute format('alter index public.rec_exposure_user_role_at rename to %I', 'rec_exposure_off_' || sfx || '_ura');
      execute format('alter index public.rec_exposure_at rename to %I', 'rec_exposure_off_' || sfx || '_at');
      execute format('alter sequence public.rec_exposure_id_seq rename to %I', 'rec_exposure_off_' || sfx || '_seq');
    else
      execute 'drop table public.rec_exposure';
    end if;
  end if;
end $$;
commit;
