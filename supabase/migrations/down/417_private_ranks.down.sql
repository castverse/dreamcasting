-- 417 되돌리기
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.pm_recent(bigint)'::regprocedure);
  n := replace(d, $q$'nick', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$, $q$'nick', p.nickname,$q$);
  if n = d then raise exception 'pm_recent(bigint): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.pm_rank(integer)'::regprocedure);
  n := replace(d, $q$'nick', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$, $q$'nick', p.nickname,$q$);
  if n = d then raise exception 'pm_rank(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.season_board(integer,integer)'::regprocedure);
  n := replace(d, $q$'nickname', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$, $q$'nickname', p.nickname,$q$);
  if n = d then raise exception 'season_board(integer,integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.eye_board(integer)'::regprocedure);
  n := replace(d, $q$select s.*, case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end nickname, (p.private and p.id is distinct from auth.uid()) priv,$q$, $q$select s.*, p.nickname,$q$);
  if n = d then raise exception 'eye_board(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  n := replace(d, $q$'nickname', nickname, 'priv', priv,$q$, $q$'nickname', nickname,$q$);
  if n = d then raise exception 'eye_board(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
end $do$;
