-- 252 되돌리기: 표 입력 트리거와 취향 함수, user_taste와 user_taste_src 표, 스위치 줄을 지움(253을 먼저 되돌릴 것)
-- 표를 지우기 전에 남겨 둠: select backup_table('user_taste'); select backup_table('user_taste_src');
drop trigger if exists votes_taste on public.votes;
drop function if exists public.votes_taste_t();
drop function if exists public.my_taste();
drop function if exists public.taste_recompute_all(int);
drop function if exists public.taste_recompute(uuid);
drop function if exists public._taste_vote_sig(uuid, real, real);
drop function if exists public._taste_region(text);
drop function if exists public._taste_genre(text);
drop function if exists public.taste_flags();
drop function if exists public._taste_on(text, uuid);
drop table if exists public.user_taste_src;
drop table if exists public.user_taste;
delete from app_config where k = 'user_taste';
