-- 347 되돌리기: 함수 2개를 지우고 스위치를 끔(줄은 남김). rec_exposure는 기록이 있으면 지우지 않고 이름만 바꿔 남김(삭제는 C 사업)
-- 실행 전: select backup_table('app_config'); 기록이 있으면 select backup_table('rec_exposure');
begin;
update public.app_config set v = jsonb_set(v, '{on}', 'false') where k = 'taste_rec_eval';
drop function if exists public.taste_rec_log(uuid, bigint, integer, text);
drop function if exists public.taste_rec_eval(integer, integer);
do $$
begin
  if to_regclass('public.rec_exposure') is not null then
    if exists (select 1 from public.rec_exposure limit 1) then
      execute 'alter table public.rec_exposure rename to rec_exposure_off_347';
    else
      execute 'drop table public.rec_exposure';
    end if;
  end if;
end $$;
commit;
