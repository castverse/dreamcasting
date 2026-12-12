-- 282 되돌리기: 함수는 274 정의로 다시 적용(supabase/migrations/274_photo_bw.sql), 위키미디어 사진은 TMDB 사진으로 되돌림
update actor_meta set photo = null, credit = null where photo like 'https://%';
alter table actor_meta drop column if exists credit;
