-- 304 (12/13 QA): 판 화면 cast_links가 8.3초 걸려 손님 요청이 시간 초과(500). people.name 인덱스가 merged_into is null 부분 인덱스뿐이라
-- "p.name = 이름" 조건이 전체 훑기를 했음. 이름, 별칭, 소속, 작품 제목 인덱스를 더함(다른 이름 찾기 함수도 같이 빨라짐)
create index if not exists people_name_idx on public.people (name);
create index if not exists people_aliases_gin on public.people using gin (aliases);
create index if not exists person_affil_qid_idx on public.person_affil (qid);
create index if not exists work_title_idx on public.work (title);
