-- 289 (12/12 David 승인): 취향 프로필 켜기
-- taste_mark_all 고침: select distinct에 clock_timestamp()가 같이 있어 같은 유저가 여러 줄로 나와 ON CONFLICT 오류
do $d$ declare d text; begin
d := pg_get_functiondef('public.taste_mark_all()'::regprocedure);
d := replace(d, 'select distinct v.user_id, clock_timestamp() from votes v join auth.users au on au.id = v.user_id', 'select u.user_id, clock_timestamp() from (select distinct v.user_id from votes v join auth.users au on au.id = v.user_id) u');
execute d; end $d$;
update app_config set v = '{"on": true}' where k = 'user_taste';
select taste_mark_all();
select taste_recompute_dirty(200);
-- taste_import(AI 취향 가져오기)는 개인정보처리방침 2027-01-07판(Gemini 위탁 목적 포함, 12/10 공지)이 시행되는 날 켬
-- cron dc-taste-dirty(10분), dc-taste-import-on(2027-01-06 15:05 UTC 한 번)은 David 승인 뒤 등록
