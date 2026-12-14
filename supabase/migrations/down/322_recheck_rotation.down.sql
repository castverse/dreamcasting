-- 322 되돌리기: vote_deck 시즌 흔들기를 빼고, 다시 묻기 함수와 집계를 걷음(기록 표는 확인 뒤 지울 것)
do $$ declare d text; begin
  d := pg_get_functiondef('public.vote_deck(integer,text)'::regprocedure);
  d := replace(d, 'then 400 + (abs(hashtext(b.id || ''sp'' || (now() at time zone ''Asia/Seoul'')::date::text || coalesce(auth.uid()::text, ''''))) % 60) else 0 end', 'then 400 else 0 end');
  execute d; end $$;
drop view if exists mart.user_reliability;
drop function if exists public.recheck_log(bigint, bigint, int, int, int);
-- drop table public.vote_recheck;
