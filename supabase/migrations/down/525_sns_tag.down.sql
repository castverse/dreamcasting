drop trigger if exists sns_post_tag on public.sns_post;
drop function if exists public._sns_tag();
do $do$ begin execute replace(pg_get_functiondef('public.sns_claim(bigint)'::regprocedure), $q$, 'tag', case when s.kind = 'post' and s.channel = 'threads' then s.src->>'tag' end)$q$, ')'); end $do$;
-- 글 문구를 되돌리려면 backup.sns_post_20261231_tag
