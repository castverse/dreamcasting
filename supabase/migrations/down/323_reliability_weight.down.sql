-- 323 되돌리기: *_w 칸은 create or replace로 뺄 수 없으므로 뷰를 지우고 322 시점 정의로 다시 만듦.
-- 322 시점 정의는 git show HEAD~:supabase/... 가 아니라 서버 백업 없이 이 파일 아래에 남김이 필요하면 pg_get_viewdef 기록을 쓸 것.
-- 가장 간단한 되돌리기: 가중치를 1로 두면 *_w 칸이 원래 숫자와 같아짐.
update app_config set v='{"w":1}' where k='rel_low_w';
