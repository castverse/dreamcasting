-- 254 되돌리기: 필모 자동 갱신 예약과 함수 제거
select cron.unschedule('dc-film-refresh');
drop function if exists public.film_refresh_kick(int);
drop function if exists public.person_upcoming(bigint);
