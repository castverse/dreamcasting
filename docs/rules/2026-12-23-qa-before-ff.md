# 지인 테스트 전 전체 QA에서 고친 것 (12/23, 결과 문서 https://claude.ai/artifact/UvWFL7UYdWqcM3LUGfSo6B)

- 닫을 수 없는 창(닉네임, 로그인)은 덱 버튼 줄(40)과 탭바(60)보다 위, 토스트(1000)보다 아래인 z-index 900(src/live_fit.css). `src/live_extra.css`는 빌드에 들어가지 않으므로 고쳐도 반영되지 않음.
- `.pg.user`는 남의 프로필에도 쓰임. 내 것만 붙이는 칸은 `pg.dataset.me==='0'`이면 붙이지 않음(c2User가 표시).
- 끝난 판의 첫 화면은 결과 칸이 맨 앞이고 강조색, 배역 칸은 "투표가 끝났어요"(live_root.js rtTpTiles). "지금" 줄에는 버튼 글자를 넣지 않음.
- "이 기기 기록 지우기"는 GATE_RST_LINK=false로 숨김(live_gate.js). 시험할 때는 ?reset=1이나 입구 로고 다섯 번.
- 서버(427, 반영 여부는 supabase 목록에서 확인): VS는 마감 시각이 지난 판을 내지 않음. 배역 촉은 app_config pm_role(on, min)로 켜고 끔. 던진 표 수는 지난 회차(votes_archive)까지 셈.
