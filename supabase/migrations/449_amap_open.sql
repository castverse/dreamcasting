-- 449 보물지도를 모두에게 열면서(12/23 David) 비로그인 하루 상한을 올림. 통신사나 학교처럼 여럿이 한 주소를 쓰는 곳에서 먼저 온 사람 때문에 막히지 않게. 로그인 계정 상한은 그대로
do $m$ declare f record; s text;
begin
  for f in select * from (values ('public.amap_net(bigint,bigint[])', '''amap_net'', 600, 900', '''amap_net'', 600, 1500'), ('public.amap_pair(bigint,bigint)', '''amap_pair'', 600, 900', '''amap_pair'', 600, 1500'), ('public.amap_path(bigint,bigint)', '''amap_path'', 200, 300', '''amap_path'', 200, 600')) v(fn, a, b) loop
    s := pg_get_functiondef(f.fn::regprocedure);
    if position(f.a in s) = 0 then raise exception '% 상한이 다름', f.fn; end if;
    execute replace(s, f.a, f.b);
  end loop;
end $m$;
