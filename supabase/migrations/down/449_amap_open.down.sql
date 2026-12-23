-- 449 되돌리기: 보물지도 비로그인 하루 상한
do $m$ declare f record; s text;
begin
  for f in select * from (values ('public.amap_net(bigint,bigint[])', '''amap_net'', 600, 900', '''amap_net'', 600, 1500'), ('public.amap_pair(bigint,bigint)', '''amap_pair'', 600, 900', '''amap_pair'', 600, 1500'), ('public.amap_path(bigint,bigint)', '''amap_path'', 200, 300', '''amap_path'', 200, 600')) v(fn, b, a) loop
    s := pg_get_functiondef(f.fn::regprocedure);
    if position(f.a in s) = 0 then raise exception '% 상한이 다름', f.fn; end if;
    execute replace(s, f.a, f.b);
  end loop;
end $m$;
