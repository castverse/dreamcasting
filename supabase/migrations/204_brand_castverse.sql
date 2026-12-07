-- 12/7 David: 앱 이름 캐스트버스(Castverse), "광장" 표현 쓰지 않음. 서버 함수 안 문구만 바꿈(지금 서버 정의 기준으로 치환)
do $$
declare f record; d text;
begin
  for f in select p.oid from pg_proc p join pg_namespace s on s.oid=p.pronamespace
           where s.nspname='public' and p.proname in ('person_trivia','invite_check','admin_confirm','prop_add') loop
    d := pg_get_functiondef(f.oid);
    d := replace(d, '드림캐스팅 광장에서', '캐스트버스에서');
    d := replace(d, '드림캐스팅 광장', '캐스트버스');
    d := replace(d, '광장 민심', '민심');
    d := replace(d, '이미 광장에 열린 판이에요', '이미 열린 판이에요');
    execute d;
  end loop;
end $$;
