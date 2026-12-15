-- 329 되돌리기
drop function if exists public.seed_deck(int,text,text,int);
drop function if exists public.taste_seed_set(int,text,text);
-- user_taste_src의 src 'seed' 줄은 숨김으로: update user_taste_src set status='hidden' where src='seed';
