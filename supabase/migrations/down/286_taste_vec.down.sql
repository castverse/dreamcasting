-- 286 되돌리기: 새 함수 3개, 표 3개, 설정 줄 1개, vector 확장을 지움(모두 이 마이그레이션이 만든 것, 기존 표와 함수는 그대로)
-- 실행 전: select backup_table('app_config'); 표에 줄이 있으면 select backup_table('entity_vec'); select backup_table('model_run');
-- 적용 직전 app_config에 taste_vec 줄이 없었고 vector 확장이 설치되어 있지 않았음을 확인했어야 함(있었다면 아래 두 줄은 빼고 실행)
drop function if exists public.taste_neighbors(text, text, int, text, text);
drop function if exists public.entity_vec_put(text, text, text, real[], int, bigint);
drop table if exists public.entity_vec;
drop function if exists public.entity_vec_check_t();
drop table if exists public.model_run;
drop table if exists public.vec_space;
delete from public.app_config where k = 'taste_vec';
-- 다른 곳에서 vector 타입을 쓰기 시작했다면 restrict라 실패함(그때는 이 줄만 빼고 끝냄)
drop extension if exists vector;
