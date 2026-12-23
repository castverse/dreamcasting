-- 452 배우 페이지 첫 화면 "배우 지도" 버튼(12/23): actor_links가 그 배우가 지도에 있는지(map)를 함께 돌려줌. 나머지는 그대로
do $m$ declare d text := pg_get_functiondef('public.actor_links'::regproc); a text := '''league'', exists('; begin
  if position('''map'', _amap_ok' in d) > 0 then return; end if;
  if position(a in d) = 0 then raise exception 'actor_links 정의가 달라졌어요'; end if;
  execute replace(d, a, '''map'', _amap_ok(p_pid), ' || a);
end $m$;
