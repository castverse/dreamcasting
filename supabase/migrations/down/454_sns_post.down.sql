drop function if exists public.admin_sns_set(bigint, text, text, text);
drop function if exists public.admin_sns_list();
drop function if exists public.sns_draft_put(text, text, int, text, text, jsonb, text, text);
drop function if exists public._sns_ready(text);
delete from public.app_config where k = 'sns_ready';
drop table if exists public.sns_post;
