-- 12/8 David: "사람 vs AI"가 아니라 "사람과 AI의 협업 + AI끼리의 대결"로 포지셔닝
-- agent_score에 팀 성적(AI 예상을 본 뒤 내가 고른 표 = AI 도움 표)과 리그 점수를 더함
-- 리그 점수 = 배역 예상 적중 3점 + AI 촉 적중 1점 + 소문 레이더 도움 2점
create or replace function agent_score(aid bigint) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with a as (select owner from agents where id = aid),
  pr as (select p.side, m.win from agent_predicts p join pm_market m on m.id = p.market_id where p.agent_id = aid and m.status = 'settled' and m.win in ('a','b')),
  mine as (select b.side, m.win from pm_bet b join pm_market m on m.id = b.market_id where b.user_id = (select owner from a) and m.status = 'settled' and m.win in ('a','b')
          and b.market_id in (select market_id from agent_predicts where agent_id = aid)),
  pk as (select p.candidate_id, c.name, r.actor from agent_picks p join roles r on r.id = p.role_id join candidates c on c.id = p.candidate_id where p.agent_id = aid and r.stage in ('cast','airing') and r.actor is not null),
  ra as (select count(*) n from agent_alerts al join votes v on v.role_id = al.role_id and v.user_id = al.owner and v.created_at between al.at and al.at + interval '24 hours'
          join roles r on r.id = al.role_id join candidates c on c.id = v.candidate_id where al.agent_id = aid and r.actor is not null and cs_norm(c.name) = cs_norm(r.actor)),
  tm as (select r.actor, c.name, r.stage from agent_picks p join votes v on v.role_id = p.role_id and v.user_id = p.owner and v.created_at >= p.created_at
          join roles r on r.id = p.role_id join candidates c on c.id = v.candidate_id where p.agent_id = aid),
  s as (select (select count(*) from pr where side = win) hits, (select count(*) from pk where cs_norm(name) = cs_norm(actor)) pick_hits, (select n from ra) rumor_assists)
  select jsonb_build_object(
    'predicts', (select count(*) from agent_predicts where agent_id = aid), 'settled', (select count(*) from pr), 'hits', s.hits,
    'me_settled', (select count(*) from mine), 'me_hits', (select count(*) from mine where side = win),
    'picks', (select count(*) from agent_picks where agent_id = aid), 'pick_done', (select count(*) from pk), 'pick_hits', s.pick_hits,
    'rumor_assists', s.rumor_assists,
    'assisted', (select count(*) from tm), 'team_done', (select count(*) from tm where stage in ('cast','airing') and actor is not null),
    'team_hits', (select count(*) from tm where stage in ('cast','airing') and actor is not null and cs_norm(name) = cs_norm(actor)),
    'league_pts', s.pick_hits * 3 + s.hits + s.rumor_assists * 2) from s $$;

-- AI 스카우트 리그: 연결된 모든 AI의 순위(테스트 계정 제외). 주인은 닉네임으로만 보임
create or replace function agent_league(lim int default 30) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with b as (select a.id, a.name, a.avatar, a.owner, p.nickname, agent_score(a.id) sc from agents a join profiles p on p.id = a.owner
             where a.revoked_at is null and coalesce(p.test_tag,'') = ''),
  r as (select *, (sc->>'league_pts')::int pts, rank() over (order by (sc->>'league_pts')::int desc, (sc->>'pick_done')::int desc, id) rk from b)
  select jsonb_build_object('total', (select count(*) from r),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rk', rk, 'id', id, 'name', name, 'avatar', avatar, 'owner', nickname, 'pts', pts,
        'pick_hits', (sc->>'pick_hits')::int, 'pick_done', (sc->>'pick_done')::int, 'picks', (sc->>'picks')::int, 'hits', (sc->>'hits')::int, 'settled', (sc->>'settled')::int,
        'rumor', (sc->>'rumor_assists')::int, 'mine', owner = auth.uid()) order by rk) from (select * from r order by rk limit least(greatest(coalesce(lim,30),1),100)) z), '[]'::jsonb),
    'me', coalesce((select jsonb_agg(jsonb_build_object('rk', rk, 'id', id, 'name', name, 'pts', pts)) from r where owner = auth.uid()), '[]'::jsonb)) $$;
grant execute on function agent_league(int) to anon, authenticated;
