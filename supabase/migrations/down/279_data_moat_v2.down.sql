-- 279 되돌리기: 하루 상한을 끄려면 _mcp_quota를 아무것도 하지 않게 바꿈(호출하는 함수는 그대로 둬도 됨)
create or replace function public._mcp_quota(aid bigint, p_tool text, p_lim int) returns void language sql as $$ select $$;
-- market_data, hype_trend의 이전 정의는 277 파일에서 다시 적용
