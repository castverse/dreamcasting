do $do$ begin execute replace(pg_get_functiondef('public.ops_today'::regproc), '_sns_react_live(r) and r.post is not null)', '_sns_react_live(r))'); end $do$;
drop function if exists public.sns_react_post(bigint, text, text);
alter table public.sns_react drop column if exists post, drop column if exists post_note;
