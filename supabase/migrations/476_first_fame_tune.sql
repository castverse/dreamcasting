-- 476: 475 손질. 덱 판 점수에서 배우 쪽 무게를 올리고, 첫 화면 작품과 커플 대결에서 중국판, 일본판을 뒤로. 스위치를 켬
do $t$
declare d text; o text;
begin
  o := pg_get_functiondef('public._first_deck_bal(text,text,bigint[],integer)'::regprocedure);
  d := replace(o, '0.55 * coalesce(tf.f, 0) + 0.45 * q.pf', '0.45 * coalesce(tf.f, 0) + 0.55 * q.pf');
  d := replace(d, '(e->>''fm'')::float8 < 0.5 then 1', '(e->>''fm'')::float8 < 0.65 then 1');
  d := replace(d, 'case when v_fame then 6 else 9 end', 'case when v_fame then 5 else 9 end');
  if d = o then raise exception '_first_deck_bal'; end if; execute d;
  o := pg_get_functiondef('public.first_works(integer)'::regprocedure);
  d := replace(o, '% 25) sc', '% 25) - case when t.cat in (''k2cn'',''k2jp'') then 100 else 0 end sc');
  if d = o then raise exception 'first_works'; end if; execute d;
  o := pg_get_functiondef('public.vs_special(text,text,text[])'::regprocedure);
  d := replace(o, 'case when ez and coalesce(', 'case when ez and tp.cat in (''k2cn'',''k2jp'') then 2 when ez and coalesce(');
  if d = o then raise exception 'vs_special'; end if; execute d;
  update app_config set v = jsonb_set(v, '{on}', 'true') where k = 'first_fame';
end $t$;
