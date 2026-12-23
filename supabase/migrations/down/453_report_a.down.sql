-- 453 되돌리기. 화면은 src/live_rep2.js REP2_ON=false
do $mig$
begin
  execute replace(pg_get_functiondef('public.my_cast_graph()'::regprocedure), $b$ 'g', t.work->'genres'->>0,$b$, '');
  execute replace(replace(pg_get_functiondef('public.my_taste(integer)'::regprocedure), $b$select pick, count(distinct role_id) n from mv group by pick$b$, $a$select pick, count(*) n from mv group by pick$a$), $b$ 'rp', (select count(distinct (role_id, pick)) from mv),$b$, '');
end $mig$;
