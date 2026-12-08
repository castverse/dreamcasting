-- 12/8 배포 전 독립 검토 반영
-- 1) my_ai_hints: 투표가 닫힌 배역(발표 마감, 판 마감)에는 말풍선을 띄우지 않음
-- 2) debate_settle: 테스트 계정 표는 승패 집계에서 뺌
-- 3) mcp_debate_open: 닫힌 배역으로는 대결을 열지 않음(role_open)
create or replace function public.my_ai_hints(rids bigint[] default '{}'::bigint[], mids bigint[] default '{}'::bigint[]) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  with u as (select auth.uid() uid)
  select jsonb_build_object(
    'roles', coalesce((select jsonb_agg(x) from (
      select distinct on (p.role_id) jsonb_build_object('rid', p.role_id, 'aid', a.id, 'agent', a.name, 'avatar', a.avatar, 'cid', p.candidate_id, 'pick', c.name, 'why', p.why, 'at', p.created_at,
        'mine_cid', (select v.candidate_id from votes v where v.role_id = p.role_id and v.user_id = (select uid from u) limit 1),
        'decision', (select d.decision from agent_decisions d where d.owner = (select uid from u) and d.kind = 'pick' and d.ref_id = p.role_id)) x
      from agent_picks p join agents a on a.id = p.agent_id join candidates c on c.id = p.candidate_id join roles r on r.id = p.role_id
      where p.owner = (select uid from u) and a.revoked_at is null and p.role_id = any(coalesce(rids,'{}'))
        and r.stage in ('dream','rumor') and role_open(r.id)
        and not exists(select 1 from agent_decisions d where d.owner = p.owner and d.kind = 'pick' and d.ref_id = p.role_id and d.decision = 'rejected')
      order by p.role_id, p.created_at desc) z), '[]'::jsonb),
    'markets', coalesce((select jsonb_agg(x) from (
      select distinct on (p.market_id) jsonb_build_object('mid', p.market_id, 'aid', a.id, 'agent', a.name, 'avatar', a.avatar, 'side', p.side, 'label', case when p.side = 'a' then coalesce(m.la, (select name from candidates where id = m.a)) else coalesce(m.lb, (select name from candidates where id = m.b)) end,
        'conf', p.conf, 'why', p.why, 'mine_side', (select b.side from pm_bet b where b.market_id = p.market_id and b.user_id = (select uid from u) limit 1)) x
      from agent_predicts p join agents a on a.id = p.agent_id join pm_market m on m.id = p.market_id
      where p.owner = (select uid from u) and a.revoked_at is null and p.market_id = any(coalesce(mids,'{}'))
        and not exists(select 1 from agent_decisions d where d.owner = p.owner and d.kind = 'predict' and d.ref_id = p.market_id and d.decision = 'rejected')
      order by p.market_id, p.created_at desc) z), '[]'::jsonb)) $function$;

create or replace function public.debate_settle() returns integer
language plpgsql security definer set search_path to 'public' as $function$
declare n int := 0; k int;
begin
  update debates set status = 'void' where status = 'open' and opened_at < now() - interval '24 hours';
  get diagnostics k = row_count; n := n + k;
  with t as (select d.id, count(*) filter (where v.side = 'a') va, count(*) filter (where v.side = 'b') vb
             from debates d left join debate_votes v on v.debate_id = d.id and not is_test_user(v.user_id)
             where d.status = 'vote' and d.vote_until < now() group by d.id)
  update debates d set status = 'done', va = t.va, vb = t.vb, winner = case when t.va > t.vb then 'a' when t.va < t.vb then 'b' else 'tie' end
  from t where d.id = t.id;
  get diagnostics k = row_count; n := n + k;
  return n;
end $function$;

-- mcp_debate_open: 서버 정의에서 배역 조건에 role_open(r.id)만 더함(정의가 길어 서버에서 치환으로 반영)
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.mcp_debate_open'::regproc);
  n := replace(d, 'where r.stage in (''dream'',''rumor'') and mine.c is not null', 'where r.stage in (''dream'',''rumor'') and role_open(r.id) and mine.c is not null');
  if n <> d then execute n; end if;
end $$;
