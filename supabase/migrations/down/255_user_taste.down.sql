-- 255 되돌리기(256을 먼저 되돌릴 것): 먼저 스위치를 끄고, 표 입력 트리거와 취향 함수를 지움
-- 표는 지우지 않고 이름만 바꿔 남김(user_taste -> user_taste_off_255 등). 다시 적용할 수 있게 기본 키 이름도 함께 바꿈
-- 서버의 기존 my_taste()와 my_taste(int)(176, 206)는 손대지 않음
update app_config set v = '{"on": false}'::jsonb where k = 'user_taste';
drop trigger if exists votes_taste on public.votes;
drop function if exists public.votes_taste_t();
drop function if exists public.my_user_taste();
drop function if exists public.taste_recompute_dirty(int);
drop function if exists public.taste_mark_all();
drop function if exists public.taste_recompute(uuid);
drop function if exists public._taste_vote_sig(uuid, real, real);
drop function if exists public._taste_pop_cut();
drop function if exists public._taste_region(text);
drop function if exists public._taste_genre(text);
drop function if exists public.taste_flags();
drop function if exists public._taste_on(text, uuid);
alter table if exists public.user_taste_src rename to user_taste_src_off_255;
alter table if exists public.user_taste_src_off_255 rename constraint user_taste_src_pkey to user_taste_src_off_255_pkey;
alter table if exists public.user_taste rename to user_taste_off_255;
alter table if exists public.user_taste_off_255 rename constraint user_taste_pkey to user_taste_off_255_pkey;
alter index if exists public.user_taste_dirty rename to user_taste_off_255_dirty;
alter table if exists public.taste_stat rename to taste_stat_off_255;
alter table if exists public.taste_stat_off_255 rename constraint taste_stat_pkey to taste_stat_off_255_pkey;
