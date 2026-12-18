-- 358 되돌리기: cron을 멈추고 함수 삭제
select cron.unschedule('dc-saved-purge');
drop function if exists public.saved_guest_purge(int);
drop function if exists public._account_purge(uuid);
