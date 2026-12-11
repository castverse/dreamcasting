-- 257 (12/10 밤, 이슈 #9 David 승인): 쓰는 곳 없는 옛 my_taste() (인자 없음, taste_profile 감쌈) 삭제
-- 206에서 my_taste_profile로 바꿈. 지금 화면(live_ux2.js tasteMount)은 my_taste(lim int)만 부름.
-- 인자 없는 my_taste()가 남아 있으면 my_taste(lim int default 3)와 겹쳐 인자 없는 호출이 "not unique"로 실패함.
-- 인자 목록 ()을 적어 인자 없는 쪽만 지움. my_taste(int)는 그대로.
-- 표를 건드리지 않으므로 백업 대상 표 없음. 되돌리기: down/257_drop_old_my_taste.down.sql
drop function if exists public.my_taste();
