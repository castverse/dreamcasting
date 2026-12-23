# 막은 배우는 후보에 오르지 않음 (2026-12-23 David)

- 막기는 cast_pool.blocked로 표시. 그 배우의 풀 줄이 여럿이면 모두 켤 것(하나라도 열려 있으면 막히지 않음)
- 자동 추천(recommend, role_pool_more)과 팬이 직접 올리기(add_candidate, 466의 _pool_blocked) 모두 이 표시를 봄
- people.blocked는 검색, 배우 페이지, 응원까지 숨기는 더 센 표시라 후보만 막을 때는 쓰지 않음
- 이미 보이는 후보는 저절로 빠지지 않으므로 in_set=false로 따로 숨길 것(행은 지우지 않음)
- 막은 사람의 이름과 사유는 저장소에 적지 않음(실존 인물)
