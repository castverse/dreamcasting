# 성우는 사이트 전체에서 뺌 (2026-12-22 David 결정)

"성우는 이 사이트 전체 DB에서 제외해야돼. 매칭해서도 안돼"

- 후보, 추천, VS 한판, 촉, 리그, 상상 CF, 배우 찾기, 배우 페이지, 소식 속 이름 어디에도 성우가 나오지 않음. 지우지 않고 숨김(389, 스위치 app_config voice_screen)
- 가리는 기준은 TMDB 출연 기록(voice_rule): 목소리와 애니메이션 출연 5편 이상, 전체의 70% 이상, 실사 출연의 9배 이상. 실사 출연이 하나라도 있으면 목소리 출연이 10편 이상일 때만. 실사와 목소리를 함께 하는 배우는 배우로 둠. 애매하면 look으로만 남기고 숨기지 않음(David가 정함)
- 흐름: Edge Function voicescan이 새로 들어온 사람의 출연 기록을 세어 voice_put → voice_stat(st voice, look, no, ok) → voice_apply가 숨김(379의 adult_hide를 같이 쓰되 person_screen.why = 'voice'). cron dc-voicescan 매일 16시대(UTC) 네 번. 이미 성우로 판정된 사람은 people, 후보에 새로 들어와도 트리거가 막음
- 잘못 숨기면 select voice_unhide(TMDB 번호). ok로 남아 다시 걸리지 않음. 숨기기 전 수는 select voice_apply(true)
- 애니메이션 작품 상세에는 출연진 칸이 없음(모두 목소리 출연). 다른 작품 출연진에서도 성우는 뺌(wdetail)
- 배우를 새로 넣거나 보여 주는 함수를 만들면 people.blocked, cast_pool.blocked를 거를 것
- 명단은 저장소, 이슈, 화면에 적지 않음(실존 인물)
