-- 242 (12/9 David): AI 회원 표의 가중치. 사람 표가 익명 AI 표보다 더 큰 영향력(보통주와 우선주처럼)
-- 단순하게: AI 회원 표도 votes에 그대로 남기되(유저의 대리인 기록), 같은 후보의 AI 회원 표 3표마다 1표만 가중치 1, 나머지 0
-- 그래서 sum(weight) 집계 함수는 그대로 정수로 돌고(속도, 정확성 영향 없음), 후보마다 AI 회원 몫은 정확히 floor(AI 표 수 / 3)
-- 비율은 app_config ai_vote_per_human(기본 3)
create or replace function public.is_agent_member(uid uuid) returns boolean language sql stable security definer set search_path to 'public'
as $$ select exists(select 1 from profiles where id = uid and member_kind = 'agent') $$;

create or replace function public._ai_rebalance(cid bigint) returns void language plpgsql security definer set search_path to 'public'
as $$
declare kk int := greatest(1, coalesce((select (c.v->>'n')::int from app_config c where c.k = 'ai_vote_per_human'), 3));
begin
  update votes v set weight = x.w
  from (select v2.user_id, v2.role_id, case when row_number() over (order by v2.created_at, v2.user_id) % kk = 0 then 1 else 0 end w
        from votes v2 join profiles p on p.id = v2.user_id and p.member_kind = 'agent' where v2.candidate_id = cid) x
  where v.user_id = x.user_id and v.role_id = x.role_id and v.weight is distinct from x.w;
end $$;

create or replace function public.votes_agent_w() returns trigger language plpgsql security definer set search_path to 'public'
as $$ begin if is_agent_member(new.user_id) then new.weight := 0; end if; return new; end $$;
drop trigger if exists votes_agent_w on votes;
create trigger votes_agent_w before insert on votes for each row execute function votes_agent_w();

create or replace function public.votes_agent_rb() returns trigger language plpgsql security definer set search_path to 'public'
as $$ begin
  if tg_op in ('INSERT','UPDATE') and is_agent_member(new.user_id) then perform _ai_rebalance(new.candidate_id); end if;
  if tg_op in ('DELETE','UPDATE') and is_agent_member(old.user_id) and (tg_op = 'DELETE' or old.candidate_id is distinct from new.candidate_id) then perform _ai_rebalance(old.candidate_id); end if;
  return null;
end $$;
drop trigger if exists votes_agent_rb on votes;
create trigger votes_agent_rb after insert or delete or update of candidate_id on votes for each row execute function votes_agent_rb();

insert into app_config(k, v) values ('ai_vote_per_human', '{"n":3}') on conflict (k) do nothing;

-- 판매용 데이터: 사람 표 세트에서 AI 회원 표를 뺌
create or replace view mart.votes_human as select user_id, role_id, candidate_id, weight, created_at from votes v
  where not is_assisted_vote(user_id, role_id, created_at) and not is_agent_member(user_id);
create or replace view mart.votes_assisted as select user_id, role_id, candidate_id, weight, created_at from votes v
  where is_assisted_vote(user_id, role_id, created_at) and not is_agent_member(user_id);

-- 새 데이터 세트: AI 회원 표
create or replace view mart.ai_member_pref as
with g as (
  select v.role_id, v.candidate_id, count(*) ai_votes, count(distinct v.user_id) users
  from votes v join profiles p on p.id = v.user_id and p.member_kind = 'agent' and p.test_tag is null
  group by 1, 2)
select r.id role_id, t.title, t.cat, r.ch, c.id candidate_id, c.person_id, c.name actor, g.ai_votes,
  round(g.ai_votes::numeric / nullif(sum(g.ai_votes) over (partition by g.role_id), 0) * 100, 1) ai_share,
  (sum(g.users) over (partition by g.role_id))::bigint users
from g join candidates c on c.id = g.candidate_id join roles r on r.id = g.role_id join topics t on t.id = r.topic_id;
insert into mart.catalog(name, title, grain, measures, k_col, note) values
  ('ai_member_pref', 'AI 회원 표', '배역 x 후보', 'AI 회원 표, 점유율, 참여 AI 회원 수', 'users', '사람 계정 없이 유저의 AI 에이전트가 대리인으로 낸 표(12/9~). 공식 집계에는 3표당 1표 가중치')
on conflict (name) do nothing;
do $$ declare d text := pg_get_viewdef('mart.agent_assisted_pref'::regclass); begin
  if position('is_agent_member' in d) = 0 then
    d := replace(d, 'WHERE (NOT is_test_user(v.user_id))', 'WHERE (NOT is_test_user(v.user_id)) AND (NOT is_agent_member(v.user_id))');
    execute 'create or replace view mart.agent_assisted_pref as ' || d;
  end if;
end $$;
