# 캐스팅 기사 연결 속도 (2026-12-22, 마이그레이션 392)

- 매시간 도는 cs_rematch가 자료가 늘며 2.7초에서 10.5초까지 길어짐. 판의 원작 제목과 배우 별칭을 기사마다 전부 읽던 것을 인덱스로 찾게 바꿈. 연결 규칙은 그대로
- 배우 별칭을 정규화해 찾을 때는 `cs_norm_arr(aliases) @> array[cs_norm(이름)]`, 판의 원작 제목은 `cs_norm(work->>'title') = ...`로 써야 인덱스를 탐
- cs_norm을 고치면 이 함수를 쓰는 인덱스(people, work, topics, candidates, agent_rumors)를 모두 다시 만들어야 함
