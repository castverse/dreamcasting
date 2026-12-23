-- 466 되돌리기: add_candidate에서 막은 배우 검사 한 줄을 빼고 도우미 함수를 지움. 467이 있으면 467부터 되돌릴 것
do $m$
declare d text := pg_get_functiondef('public.add_candidate(bigint,text,text,bigint)'::regprocedure);
begin
  execute replace(d, E'\n  if _pool_blocked(p_id) then raise exception ''이 후보는 올릴 수 없어요''; end if;', '');
  if position('_pool_blocked' in pg_get_functiondef('public.add_candidate(bigint,text,text,bigint)'::regprocedure)) > 0 then raise exception 'add_candidate에 검사 줄이 남아 있어 멈춤'; end if;
end $m$;
drop function if exists public._pool_blocked(bigint);
