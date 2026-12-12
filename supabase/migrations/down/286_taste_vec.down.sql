-- 286 되돌리기: 새 함수 3개, 표 3개, 설정 줄 1개, vector 확장을 지움(모두 이 마이그레이션이 만든 것, 기존 표와 함수는 그대로)
-- 실행 전: select backup_table('app_config');
--   entity_vec에 줄이 있으면 벡터 열을 실수 배열로 바꿔 백업(vector 열이 있는 백업 표가 남으면 확장 삭제가 실패함):
--   create table backup.entity_vec_<날짜시각> as select entity, entity_id, space, vec::real[] as vec, n_support, run_id, built_at, hidden from public.entity_vec;
--   model_run에 줄이 있으면 select backup_table('model_run');
-- 적용 직전 app_config에 taste_vec 줄이 없었고 vector 확장이 설치되어 있지 않았음(12/11 확인). 그 뒤 다른 곳이 vector를 쓰기 시작했다면 마지막 줄은 restrict라 실패하므로 그 줄만 빼고 다시 실행
-- 한 트랜잭션으로 묶어 중간에 실패하면 아무것도 바뀌지 않음
begin;
drop function if exists public.taste_neighbors(text, text, int, text, text);
drop function if exists public.entity_vec_put(text, text, text, real[], int, bigint);
drop table if exists public.entity_vec;
drop function if exists public.entity_vec_check_t();
drop table if exists public.model_run;
drop table if exists public.vec_space;
delete from public.app_config where k = 'taste_vec';
drop extension if exists vector;
commit;
