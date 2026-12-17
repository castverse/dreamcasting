-- 12/16 밤: 배우 페이지 개편을 모든 배우로 넓히며, 세상을 떠난 배우의 날을 "기억하는 날"로 보이게 person_page가 died를 돌려줌
do $m$ declare d text; begin
  d := pg_get_functiondef('public.person_page'::regproc);
  if position('''died''' in d) = 0 then
    d := replace(d, '''ig'', p.ig)', '''ig'', p.ig, ''died'', p.died)');
    execute d;
  end if;
end $m$;
