-- 12/15 ChatGPT 시험 후속(서버에 반영함, 지금 정의에서 해당 줄만 바꾸는 방식이라 다른 세션 수정 보존)
-- 1) _taste_tick: MCP 취향 카드(via mcp)는 taste_mcp 스위치로도 통과(사이트 붙여넣기는 그대로 taste_import, 2027-01-07)
do $$ declare d text := pg_get_functiondef('public._taste_tick'::regproc);
begin
  if position('taste_mcp' in d) = 0 then
    execute replace(d, 'if not public._taste_on(''taste_import'', p_uid) then', 'if not (public._taste_on(''taste_import'', p_uid) or (p_via = ''mcp'' and public._taste_on(''taste_mcp'', p_uid))) then');
  end if;
end $$;
-- 2) _taste_card_norm: 작품 이름은 정확히 같은 제목을 먼저(열린 판, 그다음 work 표), 없을 때만 비슷한 제목. "비밀의 숲"이 "비밀"로 이어졌음
--    서버에 반영한 본문은 pg_get_functiondef('public._taste_card_norm'::regproc)에서 '12/15: 제목이 정확히' 주석 아래 두 블록
