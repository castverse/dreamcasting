-- 촉별 최근 참여(pm_recent), 촉 순위(pm_rank, eye_board), 시즌 순위(season_board, 이를 쓰는 season_now와 season_report)에서
-- 비공개 회원은 줄과 순위는 그대로 두고 이름만 "비공개 회원"으로, priv true를 함께 줌(화면은 프로필 링크를 걸지 않음). 본인에게는 자기 이름 (12/23)
-- 되돌리기: down/418_private_ranks.down.sql

do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.pm_recent(bigint)'::regprocedure);
  n := replace(d, $q$'nick', p.nickname,$q$, $q$'nick', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$);
  if n = d then raise exception 'pm_recent(bigint): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.pm_rank(integer)'::regprocedure);
  n := replace(d, $q$'nick', p.nickname,$q$, $q$'nick', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$);
  if n = d then raise exception 'pm_rank(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.season_board(integer,integer)'::regprocedure);
  n := replace(d, $q$'nickname', p.nickname,$q$, $q$'nickname', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$);
  if n = d then raise exception 'season_board(integer,integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.eye_board(integer)'::regprocedure);
  n := replace(d, $q$select s.*, p.nickname,$q$, $q$select s.*, case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end nickname, (p.private and p.id is distinct from auth.uid()) priv,$q$);
  if n = d then raise exception 'eye_board(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  n := replace(d, $q$'nickname', nickname,$q$, $q$'nickname', nickname, 'priv', priv,$q$);
  if n = d then raise exception 'eye_board(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
end $do$;
