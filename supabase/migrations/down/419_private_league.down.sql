-- 419 되돌리기
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.fl_board(integer)'::regprocedure);
  n := replace(d, $q$'nickname', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$, $q$'nickname', p.nickname,$q$);
  if n = d then raise exception 'fl_board(integer): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.fl_pod_me()'::regprocedure);
  n := replace(d, $q$'nickname', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()),$q$, $q$'nickname', p.nickname,$q$);
  if n = d then raise exception 'fl_pod_me(): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  n := replace(d, $q$g.user_id, case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end nickname from$q$, $q$g.user_id, p.nickname from$q$);
  if n = d then raise exception 'fl_pod_me(): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
  d := pg_get_functiondef('public.actor_fan(bigint)'::regprocedure);
  n := replace(d, $q$'nick',case when pr.private and pr.id is distinct from auth.uid() then '비공개 회원' else pr.nickname end,'priv',(pr.private and pr.id is distinct from auth.uid()),$q$, $q$'nick',pr.nickname,$q$);
  if n = d then raise exception 'actor_fan(bigint): 바꿀 곳을 찾지 못함'; end if;
  d := n;
  execute d;
end $do$;
