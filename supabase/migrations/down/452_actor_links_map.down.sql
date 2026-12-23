-- 452 되돌리기: map 칸만 뺌
do $m$ begin execute replace(pg_get_functiondef('public.actor_links'::regproc), '''map'', _amap_ok(p_pid), ', ''); end $m$;
