-- 236 이슈 15 4번(12/9 David 범위 조정): 짝꿍 픽은 고른 뒤 공개. 고르기 전에는 "<짝꿍> 생각 보기" 접힘 버튼만 두고,
-- 펼친 뒤 고른 표는 votes.ai_seen=true로 남겨 사람 단독 표와 AI 도움 표를 나눠 집계함
-- 기준 시각(ai_seen_cutoff) 이전 표는 예전 규칙(AI 추천이 먼저 있었으면 도움 표)을 그대로 씀
create table if not exists public.ai_seen(
  user_id uuid not null references profiles(id) on delete cascade,
  role_id bigint not null references roles(id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (user_id, role_id));
alter table public.ai_seen enable row level security;
revoke all on public.ai_seen from anon, authenticated;

create or replace function public.ai_seen_cutoff() returns timestamptz language sql immutable as $$ select timestamptz '2026-12-09 21:00:00+00' $$;

create or replace function public.ai_seen_mark(p_rid bigint) returns void
 language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then return; end if;
  insert into ai_seen(user_id, role_id) values (auth.uid(), p_rid) on conflict do nothing;
end $$;
revoke all on function public.ai_seen_mark(bigint) from public, anon;
grant execute on function public.ai_seen_mark(bigint) to authenticated;

alter table public.votes add column if not exists ai_seen boolean not null default false;

create or replace function public.votes_ai_seen_t() returns trigger
 language plpgsql security definer set search_path to 'public' as $$
begin
  new.ai_seen := coalesce(new.ai_seen, false)
    or (tg_op = 'UPDATE' and coalesce(old.ai_seen, false))
    or coalesce(current_setting('dc.src', true), '') = 'ai'
    or exists(select 1 from ai_seen s where s.user_id = new.user_id and s.role_id = new.role_id);
  return new;
end $$;
drop trigger if exists votes_ai_seen on public.votes;
create trigger votes_ai_seen before insert or update on public.votes for each row execute function public.votes_ai_seen_t();

create or replace function public.is_assisted_vote(uid uuid, rid bigint, vat timestamp with time zone)
 returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from votes v where v.user_id = uid and v.role_id = rid and v.ai_seen)
      or (vat < ai_seen_cutoff() and exists(select 1 from agent_picks p join agents a on a.id = p.agent_id
                where p.owner = uid and p.role_id = rid and coalesce(p.first_at, p.created_at) <= vat)) $$;

create or replace view mart.votes_assisted as
  select v.user_id, v.role_id, v.candidate_id, v.weight, v.created_at from public.votes v
  where public.is_assisted_vote(v.user_id, v.role_id, v.created_at);
create or replace view mart.votes_human as
  select v.user_id, v.role_id, v.candidate_id, v.weight, v.created_at from public.votes v
  where not public.is_assisted_vote(v.user_id, v.role_id, v.created_at);

-- 팀 성적의 AI 도움 표도 같은 기준(기준 시각 뒤에는 짝꿍 생각을 펼쳐 본 뒤 고른 표만)
create or replace function public.agent_score(aid bigint)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  with a as (select owner from agents where id = aid),
  pr as (select p.side, m.win from agent_predicts p join pm_market m on m.id = p.market_id where p.agent_id = aid and m.status = 'settled' and m.win in ('a','b')),
  mine as (select b.side, m.win from pm_bet b join pm_market m on m.id = b.market_id where b.user_id = (select owner from a) and m.status = 'settled' and m.win in ('a','b')
          and b.market_id in (select market_id from agent_predicts where agent_id = aid)),
  pk as (select p.candidate_id, c.name, r.actor from agent_picks p join roles r on r.id = p.role_id join candidates c on c.id = p.candidate_id where p.agent_id = aid and r.stage in ('cast','airing') and r.actor is not null),
  ra as (select count(*) n from agent_alerts al join votes v on v.role_id = al.role_id and v.user_id = al.owner and v.created_at between al.at and al.at + interval '24 hours'
          join roles r on r.id = al.role_id join candidates c on c.id = v.candidate_id where al.agent_id = aid and r.actor is not null and cs_norm(c.name) = cs_norm(r.actor)),
  tm as (select r.actor, c.name, r.stage from agent_picks p join votes v on v.role_id = p.role_id and v.user_id = p.owner and v.created_at >= coalesce(p.first_at, p.created_at)
          and (v.ai_seen or v.created_at < ai_seen_cutoff())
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
    'league_pts', s.pick_hits * 3 + s.hits + s.rumor_assists * 2 + s.race_wins * 3 + s.race_beats + s.dw * 2) from s $function$;
