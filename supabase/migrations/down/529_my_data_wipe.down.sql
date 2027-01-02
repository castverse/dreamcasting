-- 529 되돌리기. 빨리 멈추기만 하려면: update app_config set v='{"on":false}' where k='data_wipe'
-- 계정 삭제와 guest_forget은 예전 정의로 돌아감(AI 추천을 승인한 계정은 삭제가 다시 실패할 수 있음)
do $$ declare r record; begin for r in select def from backup.fndefs_20270102_wipe loop execute r.def; end loop; end $$;
drop function if exists public.my_data_wipe(text, text);
drop function if exists public._wipe_ai(uuid);
drop index if exists public.ux_events_user;
delete from app_config where k = 'data_wipe';
