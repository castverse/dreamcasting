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
-- 3) _taste_card_norm 보강: 정확 일치는 열린 판 제목, 그다음 ip_work 제목(공백 무시). 비슷한 제목(sc 0.9 이상)은 글자 수 비율 0.6~1.67일 때만(비밀 ↔ 비밀의 숲 막음)
-- 4) taste_import_save: p_via mcp이면 _taste_tick(u, 'mcp_save'), _taste_tick은 mcp, mcp_save를 taste_mcp로도 통과
-- 5) taste_flags에 mcp(taste_mcp) 추가: 나 탭 "AI 취향 가져오기" 카드는 taste_mcp로 먼저 열리고 AI 앱이 보낸 카드 확인만 보임(붙여 넣기는 taste_import)
-- 6) buddy_prefetch(12/15 David 승인): 짝꿍이 없는 계정(게스트 + AI)이 추천받기를 누르면 house 짝꿍 '캐스티'를 만들고 진행
