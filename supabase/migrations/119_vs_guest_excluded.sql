-- 119 로그인 전 VS 기록(user_id 없음)은 지우지 않고 집계에서만 뺌(11/29 David 결정)
-- 대상: VS 순위(dc_vs_rate), 촉 문제 생성(pm_generate)과 정산(pm_settle), 대결 결과 표시(vs_log_add), 대결 고르기 통계(vs_pair)
-- vs_pair의 '같은 대결 다시 안 보여 주기'(세션 기준)는 그대로 둠
do $$
declare f text; d text; n text; pairs text[][] := array[
  array['dc_vs_rate', 'from vs_log where kind = ''role'' and not bad', 'from vs_log where user_id is not null and kind = ''role'' and not bad'],
  array['pm_generate', 'from vs_log l where l.pkey = p.pk and not l.bad', 'from vs_log l where l.user_id is not null and l.pkey = p.pk and not l.bad'],
  array['pm_settle', 'from vs_log where pkey = m.ref->>''pk'' and not bad', 'from vs_log where user_id is not null and pkey = m.ref->>''pk'' and not bad'],
  array['vs_log_add', 'from vs_log v where v.pkey = pk and', 'from vs_log v where v.user_id is not null and v.pkey = pk and'],
  array['vs_pair', 'from vs_log l where l.pkey = p.pk and not l.bad', 'from vs_log l where l.user_id is not null and l.pkey = p.pk and not l.bad']];
  i int;
begin
  for i in 1..array_length(pairs, 1) loop
    select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = pairs[i][1];
    n := replace(d, pairs[i][2], pairs[i][3]);
    if n = d then raise exception '% 패치 위치를 못 찾음', pairs[i][1]; end if;
    execute n;
  end loop;
end $$;
