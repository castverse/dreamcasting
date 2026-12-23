-- 466: 막은 배우를 팬이 후보로 직접 올리지 못하게(12/23 David: 앞으로 후보에 오르지 않게 막기)
-- 막기 표시는 후보 풀(cast_pool.blocked)에만 있어 자동 추천은 걸렀지만 add_candidate는 people.blocked만 보고 있었음
-- people.blocked를 켜면 검색과 배우 페이지에서도 사라지므로 쓰지 않음. 풀에 줄이 여럿이면 모두 막혔을 때만 막음(중복 정리로 한 줄만 막힌 배우가 있음)
-- 서버에 지금 있는 정의에 한 줄만 더함(465의 고인 검사는 그대로)
do $m$
declare d text := pg_get_functiondef('public.add_candidate(bigint,text,text,bigint)'::regprocedure);
  a text := $a$  if bl then raise exception '이 후보는 올릴 수 없어요'; end if;$a$;
begin
  if position('_pool_blocked' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, a, ''))) <> length(a) then raise exception 'add_candidate 정의가 예상과 달라 멈춤'; end if;
  execute $f$
    create or replace function public._pool_blocked(p_id bigint) returns boolean language sql stable security definer set search_path to 'public' as
    $b$ select coalesce(bool_and(coalesce(blocked, false)), false) from cast_pool where person_id = p_id $b$ $f$;
  revoke all on function public._pool_blocked(bigint) from public, anon, authenticated;
  execute replace(d, a, a || E'\n  if _pool_blocked(p_id) then raise exception ''이 후보는 올릴 수 없어요''; end if;');
end $m$;
