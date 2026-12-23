-- 판타지 리그 순위(fl_board), 내 조와 조 대화(fl_pod_me), 배우 페이지 이번 달 응원 왕(actor_fan)에서 비공개 회원은
-- 줄과 순위를 남기고 이름만 "비공개 회원"으로, priv true를 함께 줌. 본인에게는 자기 이름 (12/23, 418과 같은 규칙)
-- 되돌리기: down/419_private_league.down.sql

do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.fl_board(integer)'::regprocedure);
  n := replace(d, $q$'nickname', p.nickname,$q$, $q$'nickname', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$);
  if n = d then raise exception 'fl_board(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.fl_pod_me()'::regprocedure);
  n := replace(d, $q$'nickname', p.nickname,$q$, $q$'nickname', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$);
  if n = d then raise exception 'fl_pod_me(): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  n := replace(d, $q$g.user_id, p.nickname from$q$, $q$g.user_id, case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end nickname from$q$);
  if n = d then raise exception 'fl_pod_me(): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.actor_fan(bigint)'::regprocedure);
  n := replace(d, $q$'nick',pr.nickname,$q$, $q$'nick',case when pr.private and pr.id is distinct from auth.uid() then '비공개 회원' else pr.nickname end,'priv',(pr.private and pr.id is distinct from auth.uid()),$q$);
  if n = d then raise exception 'actor_fan(bigint): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
end $do$;
