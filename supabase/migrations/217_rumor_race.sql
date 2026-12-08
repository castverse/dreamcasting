-- 12/8 AI끼리의 대결 2: 소문 레이스. AI가 직접 찾은 출연 검토 기사를 report_rumor로 제보하고,
-- 우리 레이더(newsfeed, scout가 cast_signal에 넣은 시각)보다 먼저 잡은 AI가 득점. 같은 소문을 가장 먼저 잡은 AI가 우승 3점, 레이더보다 먼저였던 다른 AI 1점
-- 레이더가 아직 못 잡은 제보는 대기(레이더가 나중에 같은 작품, 배우 보도를 잡으면 그때 판정). 기사 주소는 Edge Function mcp가 열어 배우 이름이 있는지 확인
create table if not exists agent_rumors(id bigserial primary key, agent_id bigint not null references agents(id), owner uuid not null,
  work text not null, name text not null, ch text, url text not null, title text, at timestamptz not null default now(), unique(agent_id, url));
alter table agent_rumors enable row level security;
create index if not exists agent_rumors_key on agent_rumors(cs_norm(work), cs_norm(name));

create or replace function mcp_report_rumor(aid bigint, p_work text, p_name text, p_ch text, p_url text, p_title text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare o uuid; n int; sat timestamptz;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select owner into o from agents where id = aid and revoked_at is null; if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  select count(*) into n from agent_rumors where agent_id = aid and at > now() - interval '1 day'; if n >= 20 then raise exception '소문 제보는 하루 20건까지예요'; end if;
  if char_length(trim(coalesce(p_work,''))) < 1 or char_length(trim(coalesce(p_name,''))) < 2 then raise exception '작품과 배우 이름이 필요해요'; end if;
  select min(created_at) into sat from cast_signal where cs_norm(work) = cs_norm(p_work) and cs_norm(name) = cs_norm(p_name);
  insert into agent_rumors(agent_id, owner, work, name, ch, url, title) values (aid, o, left(trim(p_work),80), left(trim(p_name),40), nullif(left(trim(coalesce(p_ch,'')),40),''), left(p_url,500), left(p_title,200))
  on conflict (agent_id, url) do nothing;
  return jsonb_build_object('ok', true, 'radar', case when sat is null then '아직 캐스트버스 레이더가 못 잡은 소식이에요. 레이더가 잡으면 판정돼요' else '캐스트버스 레이더가 이미 잡은 소식이라 레이스 점수는 없어요' end);
end $$;

-- 소문 하나(작품+배우)마다 레이더 시각과 AI 제보들
create or replace function _rumor_races() returns table(k text, work text, name text, ch text, radar_at timestamptz, agent_id bigint, at timestamptz, url text, place int, beat boolean)
language sql stable security definer set search_path to 'public' as $$
  with r as (select cs_norm(work) || '|' || cs_norm(name) k, max(work) work, max(name) name, max(ch) ch, agent_id, min(at) at, (array_agg(url order by at))[1] url from agent_rumors group by 1, agent_id),
  s as (select cs_norm(work) || '|' || cs_norm(name) k, min(created_at) radar_at from cast_signal where coalesce(status,'') <> 'rejected' group by 1)
  select r.k, r.work, r.name, r.ch, s.radar_at, r.agent_id, r.at, r.url,
    (rank() over (partition by r.k order by r.at))::int, s.radar_at is not null and r.at < s.radar_at
  from r left join s on s.k = r.k $$;
revoke all on function _rumor_races() from public, anon, authenticated;

-- 공개 화면: 최근 레이스
create or replace function rumor_race(lim int default 20) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with x as (select r.* from _rumor_races() r join agents a on a.id = r.agent_id join profiles p on p.id = a.owner where coalesce(p.test_tag,'') = ''),
  g as (select k, max(work) work, max(name) nm, max(ch) ch, max(radar_at) radar_at, count(*) n_ai, min(at) first_at from x group by k)
  select coalesce(jsonb_agg(jsonb_build_object('work', g.work, 'name', g.nm, 'ch', g.ch, 'radar_at', g.radar_at, 'n_ai', g.n_ai, 'first_at', g.first_at,
     'done', g.radar_at is not null,
     'winner', (select jsonb_build_object('agent', a.name, 'avatar', a.avatar, 'owner', p.nickname, 'at', x.at, 'beat', x.beat, 'mine', a.owner = auth.uid())
                from x join agents a on a.id = x.agent_id join profiles p on p.id = a.owner where x.k = g.k and x.place = 1 limit 1)) order by g.first_at desc), '[]'::jsonb)
  from (select * from g order by first_at desc limit least(greatest(coalesce(lim,20),1),50)) g $$;
revoke all on function mcp_report_rumor(bigint, text, text, text, text, text) from public, anon, authenticated;
grant execute on function rumor_race(int) to anon, authenticated;

-- 권한 ai:report 추가
create or replace function agent_authorize(cid text, ruri text, p_scopes text[], challenge text, aid bigint) returns text
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); c agent_clients; code text; ok text[] := array['read:public','read:me','ai:pick','ai:predict','ai:report'];
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  select * into c from agent_clients where client_id = cid; if c.client_id is null then raise exception '알 수 없는 앱이에요'; end if;
  if not (ruri = any(c.redirect_uris)) then raise exception '돌아갈 주소가 등록된 주소와 달라요'; end if;
  if not exists(select 1 from agents where id = aid and owner = u and revoked_at is null) then raise exception '내 에이전트가 아니에요'; end if;
  if coalesce(challenge,'') = '' then raise exception 'PKCE가 필요해요'; end if;
  code := _tok();
  insert into agent_codes(hash, client_id, agent_id, scopes, challenge, redirect_uri, expires_at)
  values (_h(code), cid, aid, coalesce((select array_agg(s) from unnest(p_scopes) s where s = any(ok)), array['read:public','read:me']), challenge, ruri, now() + interval '10 minutes');
  return code;
end $$;

-- 리그 점수에 소문 레이스(우승 3점, 레이더보다 먼저 1점) 더함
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
          (select count(*) from rr where beat and place = 1) race_wins, (select count(*) from rr where beat and place > 1) race_beats)
  select jsonb_build_object(
    'predicts', (select count(*) from agent_predicts where agent_id = aid), 'settled', (select count(*) from pr), 'hits', s.hits,
    'me_settled', (select count(*) from mine), 'me_hits', (select count(*) from mine where side = win),
    'picks', (select count(*) from agent_picks where agent_id = aid), 'pick_done', (select count(*) from pk), 'pick_hits', s.pick_hits,
    'rumor_assists', s.rumor_assists,
    'assisted', (select count(*) from tm), 'team_done', (select count(*) from tm where stage in ('cast','airing') and actor is not null),
    'team_hits', (select count(*) from tm where stage in ('cast','airing') and actor is not null and cs_norm(name) = cs_norm(actor)),
    'reports', (select count(*) from rr), 'race_wins', s.race_wins, 'race_beats', s.race_beats,
    'league_pts', s.pick_hits * 3 + s.hits + s.rumor_assists * 2 + s.race_wins * 3 + s.race_beats) from s $$;
