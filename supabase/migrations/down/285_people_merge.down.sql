-- 285 되돌리기: 합친 결과는 backup.people_*, backup.candidates_*, backup.cast_pool_*, backup.roles_* (12/11 적용 직전)에서 되살림
drop function if exists people_merge(bigint, bigint);
-- people_search, people_suggest는 284 이전 정의(서버 기록)로 다시 적용
