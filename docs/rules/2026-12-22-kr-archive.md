# 아카이브 한국 작품 보강 (2026-12-22 David 승인)

- Edge Function krlist `{sync, from, to, lv, dry}`가 TMDB의 한국 드라마와 영화를 ip_work, ip_cast에 더함. 기본은 dry(저장 없음), 실제로 넣으려면 dry:false와 app_config arc_kr 켜기. 한 번에 80편이라, 돌려준 skip을 그대로 넘기며 같은 연도로 다시 부르고 left가 0이고 fail이 비면 끝(같은 작품이 세 번 실패하면 적어 두고 넘어감). short는 목록에서 빠졌을 수 있는 연도. 저장은 arc_kr_put이 작품과 출연진을 한 트랜잭션으로. verify_jwt 끔, service role 또는 x-buddy-key만
- 고르는 기준: 원어 한국어, 포스터 있음, 출연진 4명 이상(앞 10명 중 사진 2장 이상), 드라마는 극 장르가 있는 것만. 예능, 토크, 뉴스, 다큐, 키즈, 애니, 단막극(1~2회, 출연진 12명 이상이면 회차 기록이 덜 된 연속극으로 보고 넣음), 60분 미만 영화는 뺌. 평가 수 하한은 시기마다 다름(krlist MINV). TMDB 평가 수는 한국에서의 인기와 달라서(모래시계 5~9개) 옛 작품과 드라마는 낮게 둠
- 성인물: TMDB adult 표시로는 새므로 제목(_adult_rx)과 키워드(softcore 등)로 걸러 hold로 돌려줌. 넣지 않음. 일반 작품인데 걸린 것은 사람이 확인하고 OKKEY에 더함
- 이미 있는 작품은 건드리지 않음. 새 줄은 grp {kr_arc}, 출연진은 12명까지(서버 공간). 넣기 전후에 `select sum(pg_database_size(datname)) from pg_database`로 용량 확인(무료 한도 500MB)
- 넣은 뒤 arc_meta_refresh() 실행. 추천에 쓰이는 곳: role_pool_more, buddy_addcands_src(한국어 출연작 수), fl_tier_score(리그 섭외 등급의 경력), pool_regions_refresh, work_search, rolecard_todo, ott_draft_todo(넷플릭스 톱10에 오른 2년 넘은 작품은 판 초안이 될 수 있음). 앞뒤 결과를 비교할 것
- 되돌리기: supabase/migrations/down/381_arc_kr.down.sql
- 단막극 묶음 프로그램(베스트극장, 드라마 스페셜 등)은 krlist ANTH로 뺌
- 12/22 첫 실행: 2,422편 넣음(원어 한국어 445편에서 2,867편)
- 배우 잇기(383): krlist `{people: 60, lead: 2, dry}`가 앞 5명 배역으로 lead편 이상 나온 사진 있는 배우를 people에 이음. 이름과 생일이 같고 TMDB 번호만 비어 있던 사람은 번호를 채우고, 같은 이름이 없으면 새로 만듦. 같은 이름, 성인물로 보이는 출연작이 많은 사람, 한글 이름이 없는 사람은 만들지 않고 arc_ppl_seen에 이유만 남김(명단은 저장소와 이슈에 적지 않음). 사람 한 명에 출연 기록이 약 14KB 쌓이므로(dc-ingest-credits) 무료 한도 500MB 안에서는 lead 2까지만, 유료 전환 뒤 1로 넓힘
- 도감에서 숨기기: ip_work.genres에 '도감 숨김'을 더하면 _arc_skip이 도감 목록과 숫자에서 뺌
- 12/22 전후 비교: 리그 비용은 1,536명 중 64명이 한 단계만 바뀜. 한국 배우를 뽑는 배역의 추가 후보(role_pool_more)는 장르 경험 점수가 골고루 차서 원작 나이대에 가까운 배우가 앞으로 옴. 외국 배우 배역은 거의 그대로
- 매달 갱신(386): cron dc-arc-kr-tv, dc-arc-kr-movie, dc-arc-kr-people(매달 5일 15:05~15:20 UTC, arc_kr_kick)가 지난해와 올해 작품과 새 배우를 더함. 그래서 arc_kr은 켜 둠. 용량이 arc_kr.max_mb(485)를 넘으면 쉼, 유료 전환 뒤 올릴 것
- 배우 잇기 첫 실행(12/22): 번호를 이은 사람 228명, 새로 만든 사람 444명, 확인이 필요해 넣지 않은 사람 107명(대부분 같은 이름)
- 용량(388): arc_kr_kick은 서버 전체 합으로 셈(12/22 넣은 뒤 482MB). 새로 만든 배우의 출연 기록은 후보나 원작 배우일 때만 쌓음(dc_credit_queue). 유료 전환 뒤 두 제한을 풀 것
- 배우 연결 넓힘(394, 12/22): 주요 배역(앞 5명)으로 1편만 나온 배우까지. 1,067명 중 822명 이음(번호 이음 83, 새로 만듦 739), 나머지는 같은 이름, 한글 이름 없음 등. 쉬는 용량 기준은 유료 전환 뒤 app_config arc_kr max_mb 6000(예전 485, 운영 값만 바꿈). 위 줄의 2편 기준과 485는 이 줄로 바뀜. 출연 기록 쌓기 제한(dc_credit_queue)은 서버를 Small로 올린 뒤 풀 것
- 배우를 새로 이은 뒤에는 voicescan을 바로 돌려 성우를 거를 것(매달 갱신은 cron 순서로 이어짐)
