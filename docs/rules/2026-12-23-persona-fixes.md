# 가상 유저 3개월 체험에서 나온 버그 고침 (12/23)

- **숨긴 판은 열린 판이 아님**: 숨긴 판은 closed_at이 비고 closes_at이 먼 미래, opens_at이 2099년. 열린 판을 고를 때는 늘 `t.closed_at is null and t.opens_at <= now() and t.closes_at > now()` 세 조건을 함께 씀(447: person_page, user_page, my_insights, news_feed, person_news_facts)
- **내 표를 셀 때는 votes와 votes_archive를 함께**(447 my_taste). 지난 회차 표의 "전체 1위와 일치"는 그 회차의 1위와 비교. 명함 계산(taste_recompute)은 추천에 쓰이므로 아직 votes만 셈(David 결정 대기)
- **모르는 것을 0으로 보이지 않기**: 아직 못 받은 값, 투표 전이라 가린 값(races.seen false)은 "0표", "아직 비어 있어요", "첫 이야기"로 쓰지 않음. 0표인 후보에는 순위를 붙이지 않음
- **판을 옮기면** 이전 판 내용이 남는 칸은 live_body.html tClear 목록에 넣음(12/23 sideTop 추가)
- **한자, 가나 이름**은 좁은 자리(촉 사진, VS 확정 버튼)에서 한글 읽기만 씀
- 나 탭 "자세한 리포트 보기"는 화면에 없는 옛 다이어리 칸 #insight를 시트로 잠시 옮겨 보여 줌(live_ux2.js MTR). 닫거나 다른 시트를 열면 제자리로
- "배역 적중"은 "발표 적중"으로: 실제 캐스팅 발표를 맞힌 비율이라 팬 투표 1위와 같은 "적중" 알림과 다름
- 비속어 허용 낱말(bad_word_allow)에 정색, 염색, 검색 등 "색"으로 끝나는 낱말 15개 추가("정색할"이 가려졌음)
