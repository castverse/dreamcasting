-- 117 화면 이름 정리: '안목 포인트'를 '포인트'로. 안목은 촉 적중률(eye_board)에만 씀
do $$
declare r record; d text; n int := 0;
begin
  for r in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace
           where s.nspname = 'public' and p.prokind = 'f' and pg_get_functiondef(p.oid) like '%안목 포인트%' loop
    d := pg_get_functiondef(r.oid);
    execute replace(d, '안목 포인트', '포인트');
    n := n + 1;
  end loop;
  raise notice 'patched %', n;
end $$;
