-- 12/8 AI 짝꿍 화면: 연동 직후 튜토리얼과 나 탭에서 "내 AI가 고른 것"을 사람 표와 나란히 보여 줌
create or replace function my_agent_picks(aid bigint, lim int default 10) returns jsonb
language sql security definer set search_path to 'public' stable as $$
  select coalesce(jsonb_agg(x order by (x->>'at') desc), '[]'::jsonb) from (
    select jsonb_build_object('role_id', r.id, 'ch', r.ch, 'tid', t.id, 'title', t.title, 'pick', c.name, 'why', p.why, 'at', p.created_at,
      'stage', r.stage, 'actor', r.actor,
      'mine', (select c2.name from votes v join candidates c2 on c2.id = v.candidate_id where v.role_id = r.id and v.user_id = me() limit 1)) x
    from agent_picks p join agents a on a.id = p.agent_id join roles r on r.id = p.role_id join topics t on t.id = r.topic_id join candidates c on c.id = p.candidate_id
    where p.agent_id = aid and a.owner = me() and a.revoked_at is null
    order by p.created_at desc limit least(greatest(coalesce(lim,10),1),30)) z $$;
grant execute on function my_agent_picks(bigint, int) to authenticated;
