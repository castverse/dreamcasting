-- 466 되돌리기: add_candidate에서 막은 배우 검사 한 줄을 빼고 도우미 함수를 지움
do $m$
declare d text := pg_get_functiondef('public.add_candidate(bigint,text,text,bigint)'::regprocedure);
begin
  execute replace(d, E'\n  if _pool_blocked(p_id) then raise exception ''이 후보는 올릴 수 없어요''; end if;', '');
end $m$;
drop function if exists public._pool_blocked(bigint);
