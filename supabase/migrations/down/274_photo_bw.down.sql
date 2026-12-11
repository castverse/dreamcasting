-- 274 되돌리기: 함수와 기록 표를 없앰. 바뀐 사진은 actor_meta.note에 '흑백 대신 컬러 사진(자동'이 있는 줄의 photo를 backup 사본에서 되살림
drop function if exists photo_bw_put(text, jsonb); drop function if exists photo_bw_todo(int); drop table if exists photo_bw;
