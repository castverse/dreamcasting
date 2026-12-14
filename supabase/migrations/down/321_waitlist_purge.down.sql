select cron.unschedule('dc-waitlist-purge');
drop function if exists public.waitlist_purge();
