-- 12/23 David: 내 캐스팅 리포트 A안(얼굴 무대). 데이터 등급 T1(본인 표만)
-- 1) my_cast_graph: 작품 첫 장르(g)를 더함. 예전 칸은 그대로
-- 2) my_taste: 다시 열린 투표에서 같은 배역을 또 고르면 새 배역으로 세던 것. 최애 수는 배역 기준, rp는 (배역, 배우) 서로 다른 수
do $mig$
declare d text; n text;
begin
  d := pg_get_functiondef('public.my_cast_graph()'::regprocedure);
  if position($a$'ptype', c.pick,$a$ in d) = 0 then raise exception 'my_cast_graph: 고칠 자리를 찾지 못함'; end if;
  if position($a$'g', t.work$a$ in d) = 0 then
    execute replace(d, $a$'ptype', c.pick,$a$, $b$'ptype', c.pick, 'g', t.work->'genres'->>0,$b$);
  end if;
  d := pg_get_functiondef('public.my_taste(integer)'::regprocedure);
  if position($a$select pick, count(*) n from mv group by pick$a$ in d) = 0 or position($a$'actors', (select count(distinct pick) from mv),$a$ in d) = 0 then raise exception 'my_taste: 고칠 자리를 찾지 못함'; end if;
  n := replace(d, $a$select pick, count(*) n from mv group by pick$a$, $b$select pick, count(distinct role_id) n from mv group by pick$b$);
  n := replace(n, $a$'actors', (select count(distinct pick) from mv),$a$, $b$'actors', (select count(distinct pick) from mv), 'rp', (select count(distinct (role_id, pick)) from mv),$b$);
  execute n;
end $mig$;
