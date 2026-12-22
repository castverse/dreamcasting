-- 380 되돌리기(화면은 src/live_arc.js ARC_ON=false를 먼저 배포)
select cron.unschedule('dc-arc-meta') where exists (select 1 from cron.job where jobname = 'dc-arc-meta');
drop function if exists public.arc_mine(bigint[],bigint[]), public.arc_find(text), public.arc_today(), public.arc_role(bigint), public.arc_roles(text,int,int), public.arc_people(text,text,int,int), public.arc_works(int,text,int,int), public.arc_meta(), public.arc_meta_refresh(), public._arc_meta_calc();
drop table if exists public.arc_cache;
drop function if exists public._arc_role_j(public._arc_role_v);
drop view if exists public._arc_role_v;
drop function if exists public._arc_face(bigint), public._arc_gen(text), public._arc_skip(text[]), public._arc_ini(text);
