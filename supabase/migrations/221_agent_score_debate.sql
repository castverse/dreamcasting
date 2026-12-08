-- 12/8 통합: 변론 대결 승리(218 debate_wins, 테스트 대결 제외)를 리그 점수에 2점으로 합침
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
  rr as (select place, beat from _rumor_races() where agent_id = aid),
  s as (select (select count(*) from pr where side = win) hits, (select count(*) from pk where cs_norm(name) = cs_norm(actor)) pick_hits, (select n from ra) rumor_assists,
          (select count(*) from rr where beat and place = 1) race_wins, (select count(*) from rr where beat and place > 1) race_beats, coalesce(debate_wins(aid), 0) dw)
  select jsonb_build_object(
    'predicts', (select count(*) from agent_predicts where agent_id = aid), 'settled', (select count(*) from pr), 'hits', s.hits,
    'me_settled', (select count(*) from mine), 'me_hits', (select count(*) from mine where side = win),
    'picks', (select count(*) from agent_picks where agent_id = aid), 'pick_done', (select count(*) from pk), 'pick_hits', s.pick_hits,
    'rumor_assists', s.rumor_assists,
    'assisted', (select count(*) from tm), 'team_done', (select count(*) from tm where stage in ('cast','airing') and actor is not null),
    'team_hits', (select count(*) from tm where stage in ('cast','airing') and actor is not null and cs_norm(name) = cs_norm(actor)),
    'reports', (select count(*) from rr), 'race_wins', s.race_wins, 'race_beats', s.race_beats, 'debate_wins', s.dw,
    'league_pts', s.pick_hits * 3 + s.hits + s.rumor_assists * 2 + s.race_wins * 3 + s.race_beats + s.dw * 2) from s $$;
