# 정기 QA에서 생긴 규칙 (2027-01-02)

- **해가 바뀔 때**: 올해(NOW_Y) 작품은 대부분 아직 공개 전. 공개됐는지는 `wAired(w)`(live_ext.js)로 봄. 지난해까지는 공개, 올해 것은 평가가 하나라도 있을 때만. 작품 화면은 날짜로 확인한 `d._sn`을 씀. 서버는 rate_work, rate_perf 모두 `_arc_soon_v`도 봄(533)
- 작품 도감이 처음 펼쳐지는 해는 `arcY0`(live_arc.js): 1월부터 3월까지는 지난해
- **바깥 글자를 REST 주소에 넣을 때**는 목록 전체를 `encodeURIComponent`로 감쌈. 배역 이름의 `#`, `&` 때문에 조회가 400으로 끝나 같은 이름을 AI에 다시 묻고 있었음(meta, wdetail, orig)
- **수상 중복**은 `_award_key(상 이름)`이 같은지로 봄(연도, 부문, 남녀, 장르 구간을 떼고 비교). 같은 시상식의 다른 상은 따로 남음
- **이름만 같은 다른 배우**: 추천 풀 배우와 TMDB 번호와 생일이 모두 다른 사람에게 붙으면 그 후보는 in_set false로 들어감(link_candidate_person)
- 배역 이름(roles.ch)을 고치면 그 판 후보 소개(blurb)를 자동으로 다시 씀. 소개와 추천 이유의 배역 이름은 괄호 속 한국어 읽기를 먼저 씀(blurb, recommend)
- 게스트에게는 `fl_pod_me`를 부르지 않음(로그인 전용 함수)
- 되돌리기: supabase/migrations/down/533_regular_qa.down.sql
