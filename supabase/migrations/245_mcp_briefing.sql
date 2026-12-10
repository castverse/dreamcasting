-- 12/9 David: 외부 AI는 보조 채널. 예약 실행으로 briefing 한 번이면 할 일이 정리돼 나옴
create or replace function public.mcp_briefing(aid bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare o uuid; nm text; s timestamptz; nick text; out jsonb;
begin
  select owner, name into o, nm from agents where id = aid and revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  select nickname into nick from profiles where id = o;
  s := greatest(coalesce((select max(created_at) from agent_acts where agent_id = aid and tool = 'briefing'), now() - interval '1 day'), now() - interval '3 days');
  out := jsonb_build_object(
    'owner', nick, 'agent', nm, 'since', s, 'now', now(),
    'news', mcp_whats_new(aid, s),
    'todo_roles', (select coalesce(jsonb_agg(x), '[]') from (
        select jsonb_build_object('role_id', r.id, 'work', t.title, 'role', r.ch, 'about', r.descr, 'closes_at', t.closes_at, 'rumor_at', r.rumor_at, 'url', 'https://castverse.app/#' || t.id,
          'candidates', (select coalesce(jsonb_agg(jsonb_build_object('candidate_id', c.id, 'name', c.name, 'fan', exists(select 1 from fan_follows f where f.user_id = o and f.person_id = c.person_id)) order by c.id), '[]')
                         from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed'))) x
        from roles r join topics t on t.id = r.topic_id
        where r.stage in ('dream','rumor') and role_open(r.id)
          and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = o)
          and not exists(select 1 from agent_picks p where p.agent_id = aid and p.role_id = r.id)
          and not exists(select 1 from agent_decisions d where d.owner = o and d.kind = 'pick' and d.ref_id = r.id)
          and (select count(*) from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed')) >= 2
        order by exists(select 1 from candidates c join fan_follows f on f.person_id = c.person_id and f.user_id = o where c.role_id = r.id) desc,
                 (r.rumor_at is not null) desc, t.closes_at asc nulls last
        limit 3) z),
    'waiting_approval', (select count(*) from agent_picks p join roles r on r.id = p.role_id
        where p.owner = o and r.stage in ('dream','rumor') and role_open(r.id)
          and not exists(select 1 from votes v where v.role_id = p.role_id and v.user_id = o)
          and not exists(select 1 from agent_decisions d where d.owner = o and d.kind = 'pick' and d.ref_id = p.role_id)),
    'settled_bets', (select jsonb_build_object('n', count(*), 'won', count(*) filter (where b.result = 'win'), 'payout', coalesce(sum(b.payout), 0))
        from pm_bet b join pm_market m on m.id = b.market_id where b.user_id = o and m.settled_at > s),
    'closing_soon', (select count(*) from roles r join topics t on t.id = r.topic_id
        where r.stage in ('dream','rumor') and role_open(r.id) and t.closes_at between now() and now() + interval '48 hours'
          and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = o)),
    'inbox_url', 'https://castverse.app/#agent/inbox',
    'how', '1) news는 주인에게 먼저 짧게 알려요. 2) todo_roles마다 role_brief로 근거를 보고 ai_pick(추천, 이유, ranking)을 남겨요. 3) 끝에 "추천 N개를 AI 추천함에 올렸어요"와 inbox_url을 주인에게 줘요. 고르기와 승인은 주인이 해요.');
  return out;
end $$;
revoke all on function public.mcp_briefing(bigint) from public, anon, authenticated;
