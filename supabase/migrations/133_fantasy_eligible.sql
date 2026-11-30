-- 133 영입 시장과 영입은 "지금 열린 판에 실제로 보이는 후보(in_set)"인 배우만. 예전 추천에서 밀려난 후보(109명)가 시장에 섞이던 문제
create or replace function public.fl_eligible(pid bigint) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
    where c.person_id = pid and c.kind = 'actor' and coalesce(c.in_set, true) and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()))
$$;
revoke execute on function public.fl_eligible(bigint) from public, anon, authenticated;
do $$
declare d text;
begin
  d := pg_get_functiondef('public.fl_market(text,integer)'::regprocedure);
  if position('fl_eligible' in d) = 0 then
    d := replace(d, 'where fp.round = r and not coalesce(p.blocked, false) and p.died is null),', 'where fp.round = r and not coalesce(p.blocked, false) and p.died is null and fl_eligible(p.id)),');
    if position('fl_eligible' in d) = 0 then raise exception 'fl_market 패치 실패'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.fl_add(bigint)'::regprocedure);
  if position('fl_eligible' in d) = 0 then
    d := replace(d, 'if c is null then raise exception', 'if c is null or not fl_eligible(pid) then raise exception');
    if position('fl_eligible' in d) = 0 then raise exception 'fl_add 패치 실패'; end if;
    execute d;
  end if;
end $$;
