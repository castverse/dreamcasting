-- 12/8 David: AI 추천을 콘텐츠 안에 아바타 말풍선으로 띄우고(인라인), 별도 페이지(#agent/inbox)에서 승인, 수정, 거절을 한 번에.
-- 승인과 수정으로 던진 판 표는 사람 행동(cast_vote)이고, AI 예상(agent_picks) 뒤에 낸 표라 216 assisted 정의에 그대로 들어감. 출처 표시는 dc.src 'ai'
-- 거절한 추천은 인라인과 추천함 모두에서 다시 띄우지 않음. 촉 추천은 걸 포인트가 필요해 승인 시 촉 상세로 보냄(결정만 기록)
create table if not exists agent_decisions(
  owner uuid not null, kind text not null check (kind in ('pick','predict')), ref_id bigint not null,
  agent_id bigint references agents(id), decision text not null check (decision in ('accepted','edited','rejected')),
  cid bigint, side text, at timestamptz not null default now(), primary key(owner, kind, ref_id));
alter table agent_decisions enable row level security;

-- 투표 출처에 'ai'(AI 추천함이나 인라인 추천에서 사람이 승인, 수정해 던진 표) 추가
create or replace function cast_vote_src(rid bigint, cid bigint, src text) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  perform set_config('dc.src', case when src in ('wheel','board','vs','actor','deck','ai') then src else 'board' end, true);
  perform cast_vote(rid, cid);
  if src='vs' then insert into events(kind,user_id,topic_id,role_id,candidate_id) select 'vs_auto_vote', me(), r.topic_id, rid, cid from roles r where r.id=rid; end if;
end $$;

-- 인라인용: 여러 배역과 촉의 내 AI 추천을 한 번에(거절한 것은 뺌)
create or replace function my_ai_hints(rids bigint[] default '{}', mids bigint[] default '{}') returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with u as (select auth.uid() uid)
  select jsonb_build_object(
    'roles', coalesce((select jsonb_agg(x) from (
      select distinct on (p.role_id) jsonb_build_object('rid', p.role_id, 'aid', a.id, 'agent', a.name, 'avatar', a.avatar, 'cid', p.candidate_id, 'pick', c.name, 'why', p.why, 'at', p.created_at,
        'mine_cid', (select v.candidate_id from votes v where v.role_id = p.role_id and v.user_id = (select uid from u) limit 1),
        'decision', (select d.decision from agent_decisions d where d.owner = (select uid from u) and d.kind = 'pick' and d.ref_id = p.role_id)) x
      from agent_picks p join agents a on a.id = p.agent_id join candidates c on c.id = p.candidate_id
      where p.owner = (select uid from u) and a.revoked_at is null and p.role_id = any(coalesce(rids,'{}'))
        and not exists(select 1 from agent_decisions d where d.owner = p.owner and d.kind = 'pick' and d.ref_id = p.role_id and d.decision = 'rejected')
      order by p.role_id, p.created_at desc) z), '[]'::jsonb),
    'markets', coalesce((select jsonb_agg(x) from (
      select distinct on (p.market_id) jsonb_build_object('mid', p.market_id, 'aid', a.id, 'agent', a.name, 'avatar', a.avatar, 'side', p.side, 'label', case when p.side = 'a' then coalesce(m.la, (select name from candidates where id = m.a)) else coalesce(m.lb, (select name from candidates where id = m.b)) end,
        'conf', p.conf, 'why', p.why, 'mine_side', (select b.side from pm_bet b where b.market_id = p.market_id and b.user_id = (select uid from u) limit 1)) x
      from agent_predicts p join agents a on a.id = p.agent_id join pm_market m on m.id = p.market_id
      where p.owner = (select uid from u) and a.revoked_at is null and p.market_id = any(coalesce(mids,'{}'))
        and not exists(select 1 from agent_decisions d where d.owner = p.owner and d.kind = 'predict' and d.ref_id = p.market_id and d.decision = 'rejected')
      order by p.market_id, p.created_at desc) z), '[]'::jsonb)) $$;

-- 추천함: 아직 결정하지 않은 내 AI 추천(열린 배역 중 내가 안 고른 것, 열린 촉 중 내가 안 건 것)
create or replace function ai_inbox() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with u as (select me() uid),
  pk as (select distinct on (p.role_id) p.*, a.name agent, a.avatar from agent_picks p join agents a on a.id = p.agent_id
         where p.owner = (select uid from u) and a.revoked_at is null order by p.role_id, p.created_at desc),
  pr as (select distinct on (p.market_id) p.*, a.name agent, a.avatar from agent_predicts p join agents a on a.id = p.agent_id
         where p.owner = (select uid from u) and a.revoked_at is null order by p.market_id, p.created_at desc),
  r1 as (select pk.*, r.ch, r.descr, t.id tid, t.title, t.closes_at, c.name pick from pk join roles r on r.id = pk.role_id join topics t on t.id = r.topic_id join candidates c on c.id = pk.candidate_id
         where r.stage in ('dream','rumor') and topic_open(t.id)
           and not exists(select 1 from votes v where v.role_id = pk.role_id and v.user_id = pk.owner)
           and not exists(select 1 from agent_decisions d where d.owner = pk.owner and d.kind = 'pick' and d.ref_id = pk.role_id)),
  m1 as (select pr.*, m.a, m.b, m.q, m.la, m.lb, m.ia, m.ib, m.closes_at, m.topic_id from pr join pm_market m on m.id = pr.market_id
         where m.status = 'open' and m.closes_at > now()
           and not exists(select 1 from pm_bet b where b.market_id = pr.market_id and b.user_id = pr.owner)
           and not exists(select 1 from agent_decisions d where d.owner = pr.owner and d.kind = 'predict' and d.ref_id = pr.market_id))
  select jsonb_build_object(
    'roles', coalesce((select jsonb_agg(jsonb_build_object('rid', role_id, 'aid', agent_id, 'agent', agent, 'avatar', avatar, 'cid', candidate_id, 'pick', pick, 'why', why, 'at', created_at,
        'ch', ch, 'descr', descr, 'tid', tid, 'title', title, 'closes_at', closes_at,
        'cands', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.id), '[]') from candidates c where c.role_id = r1.role_id)) order by closes_at asc nulls last, created_at desc) from r1), '[]'::jsonb),
    'markets', coalesce((select jsonb_agg(jsonb_build_object('mid', market_id, 'aid', agent_id, 'agent', agent, 'avatar', avatar, 'side', side, 'conf', conf, 'why', why, 'at', created_at,
        'q', q, 'la', coalesce(la, (select name from candidates where id = m1.a)), 'lb', coalesce(lb, (select name from candidates where id = m1.b)), 'ia', ia, 'ib', ib, 'closes_at', closes_at, 'tid', topic_id) order by closes_at asc) from m1), '[]'::jsonb),
    'count', (select count(*) from r1) + (select count(*) from m1)) $$;

-- 결정: 배역 승인(AI 추천 후보로), 수정(내가 고른 다른 후보로)은 판 표를 사람 행동으로 던지고 기록. 거절은 기록만. 촉은 결정만 기록(걸기는 촉 상세에서 사람이)
create or replace function agent_decide(p_kind text, p_ref bigint, p_decision text, p_cid bigint default null, p_side text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); aid bigint; ac bigint;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_kind not in ('pick','predict') or p_decision not in ('accepted','edited','rejected') then raise exception '잘못된 요청이에요'; end if;
  if p_kind = 'pick' then
    select p.agent_id, p.candidate_id into aid, ac from agent_picks p join agents a on a.id = p.agent_id where p.owner = u and p.role_id = p_ref and a.revoked_at is null order by p.created_at desc limit 1;
    if aid is null then raise exception '내 AI 추천이 없는 배역이에요'; end if;
    if p_decision = 'accepted' then p_cid := ac; end if;
    if p_decision in ('accepted','edited') then
      if p_cid is null or not exists(select 1 from candidates where id = p_cid and role_id = p_ref) then raise exception '이 배역의 후보가 아니에요'; end if;
      perform cast_vote_src(p_ref, p_cid, 'ai');
    end if;
  else
    select p.agent_id into aid from agent_predicts p join agents a on a.id = p.agent_id where p.owner = u and p.market_id = p_ref and a.revoked_at is null order by p.created_at desc limit 1;
    if aid is null then raise exception '내 AI 촉이 없는 촉이에요'; end if;
  end if;
  insert into agent_decisions(owner, kind, ref_id, agent_id, decision, cid, side) values (u, p_kind, p_ref, aid, p_decision, p_cid, p_side)
  on conflict (owner, kind, ref_id) do update set decision = excluded.decision, cid = excluded.cid, side = excluded.side, agent_id = excluded.agent_id, at = now();
  return jsonb_build_object('ok', true, 'cid', p_cid);
end $$;

grant execute on function my_ai_hints(bigint[], bigint[]) to anon, authenticated;
grant execute on function ai_inbox() to authenticated;
grant execute on function agent_decide(text, bigint, text, bigint, text) to authenticated;
