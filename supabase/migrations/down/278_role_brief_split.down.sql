-- 278 되돌리기: buddy_brief를 mcp_role_brief(p_rid)로 되돌리고 mcp_role_brief를 214 정의(득표율 포함)로 다시 적용한 뒤 _role_brief_full을 지움
do $d$ declare s text := pg_get_functiondef('public.buddy_brief(bigint, text)'::regprocedure);
begin execute replace(s, '_role_brief_full(p_rid)', 'mcp_role_brief(p_rid)'); end $d$;
-- mcp_role_brief 214 정의는 supabase/migrations/214_*.sql에서 다시 적용
