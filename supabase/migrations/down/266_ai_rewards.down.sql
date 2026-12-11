-- 266 되돌리기: 보상과 리포트 함수를 지움. app_config ai_rewards 줄은 지우지 않고 끔
drop function if exists public.mcp_report(bigint, text);
drop function if exists public.my_ai_rewards();
drop function if exists public._early_topics();
drop function if exists public._ai_badges(jsonb);
drop function if exists public._achv_o(uuid);
-- _taste_match_o와 mcp_taste_match는 남김(263과 같은 결과에 works만 더한 것이라 되돌릴 필요 없음)
update public.app_config set v = '{"on": false}'::jsonb where k = 'ai_rewards';
