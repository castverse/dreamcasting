-- 표를 지우면 유저가 고른 기록이 사라지므로 함수만 거둠. 화면은 SHP_ON=false
drop function if exists public.shelf_mine(text[]);
drop function if exists public.shelf_put(jsonb, boolean);
-- arc_mine의 at 칸은 있어도 해가 없지만, 빼려면 아래처럼 지금 정의에서 되돌림
do $do$
declare s text := pg_get_functiondef('public.arc_mine(bigint[],bigint[])'::regprocedure);
begin execute replace(s, '''at'',case when auth.uid() is not null then extract(epoch from at)::bigint end,', ''); end $do$;
