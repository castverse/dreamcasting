-- 277 되돌리기: mcp_role_brief_for를 지우고(Edge Function mcp는 다시 mcp_role_brief를 부르게 되돌릴 것),
-- mcp_hype_trend는 263 정의(35일 series 포함)로 되돌림. mcp_market_data는 276 정의로 되돌리려면 276 파일을 다시 적용
drop function if exists public.mcp_role_brief_for(bigint, bigint);
-- mcp_hype_trend 263 정의는 supabase/migrations/263_ai_level_mcp_insight.sql에서 다시 적용
