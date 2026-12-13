select cron.unschedule('dc-close-soon');
drop function if exists public.close_soon_notify();
