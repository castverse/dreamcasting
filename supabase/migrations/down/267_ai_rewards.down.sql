-- 267 되돌리기: 보상과 리포트 함수를 지움. app_config ai_rewards 줄은 지우지 않고 끔
-- 순서: 먼저 Edge Function mcp를 이 PR 이전 저장소 기준(report 도구 없음)으로 재배포한 뒤 이 파일을 실행. 그러지 않으면 연결한 AI가 report를 부를 때 함수 없음 오류
drop function if exists public.mcp_report(bigint, text);
drop function if exists public.my_ai_rewards();
drop function if exists public._early_topics();
drop function if exists public._ai_badges(jsonb);
drop function if exists public._achv_o(uuid);
-- _taste_match_o와 mcp_taste_match는 남김. 263과 다른 점: actors에 id 추가, works 추가, why와 note 문구에서 "주인이" 뺌(데이터 변경 없음, 응답 형식만)
update public.app_config set v = '{"on": false}'::jsonb where k = 'ai_rewards';
