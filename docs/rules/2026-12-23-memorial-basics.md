# 세상을 떠난 배우 페이지: 날짜와 권유 먼저 고치기 (2026-12-23 David "먼저 고쳐줘")

- "기억하는 날"은 생일이 아니라 별세일(people.died). 이름 아래에 "1975. 3. 2 ~ 2023. 12. 27"처럼 생몰일을 적음(live_ap2.js ap2Life). 별세 원인은 어디에도 적지 않음
- 기억하는 날은 D-4처럼 세지 않고 날짜로만(ap2Md, live_ux2.js fdDD). 케이크 그림도 쓰지 않음
- 세상을 떠난 배우 페이지에는 새 배역 추천(roleHub), 상상 CF 줄, 팬 광고판, "이어 가기" 권유를 그리지 않음. 서버도 광고 자리(_ad_slot_ok)와 상상 CF 대상(cf_tg_ok)에서 막음(464)
- 별세일이 비어 있으면 활동 중인 배우로 다뤄짐. deathsync는 추천 풀(cast_pool)에 있는 배우만 대조하므로 풀 밖 배우는 빠질 수 있음(김주혁, 송재림이 그랬음). 전체 대조는 아직 안 함
- 디자인(은빛 기록 등), "별세"와 "소천" 표기, 고인이 연기했던 배역의 투표, 후보 올리기 막기는 David 결정을 기다림: https://claude.ai/artifact/2KMoFX5UkARERm3vE46rBu
- 되돌리기: 화면은 이 커밋을 되돌림, 서버는 supabase/migrations/down/464_memorial_basics.down.sql
