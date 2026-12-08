-- 213 (12/8): 제목 비교 cs_norm이 작품 12만 개를 매번 다 읽어 scout_add가 시간 초과. 식 인덱스로 바로 찾게 함(cs_match, ip_watch_rescore 함께 빨라짐)
create index if not exists work_cs_norm_title on work (cs_norm(title));
create index if not exists topics_cs_norm_title on topics (cs_norm(title));
create index if not exists people_cs_norm_name on people (cs_norm(name));
create index if not exists candidates_role_cs_norm on candidates (role_id, cs_norm(name));
