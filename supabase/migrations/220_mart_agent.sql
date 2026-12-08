-- 12/8 데이터 상품에서 사람 단독 표와 AI 도움 표 나누기 (AI 짝꿍 협업 포지셔닝, 216 assisted와 같은 정의)
-- AI 도움 표: 같은 배역에 그 유저의 AI가 남긴 스카우트 리포트(agent_picks)가 표보다 먼저 있던 표
-- 결정: 기존 표 기반 mart 데이터 세트는 열과 grain을 그대로 두고 "사람 단독 표"만 세도록 바꿈.
--   이유 1) 소비 형식(열, 행 단위) 그대로라 받는 쪽 코드와 CSV가 깨지지 않음
--   이유 2) 데이터 상품의 값은 "팬 민심"이고, AI 추천을 보고 낸 표가 섞이면 예측력과 선호 지표가 오염됨
--   AI 도움 표는 새 데이터 세트 agent_assisted_pref, ai_vs_fan_forecast에서 따로 봄
-- 한계: agent_picks는 같은 배역에 다시 추천하면 created_at이 새로 바뀜(214 on conflict). 표 뒤에 추천을 고치면 그 표는 사람 단독으로 셈

create or replace function public.is_assisted_vote(uid uuid, rid bigint, vat timestamptz) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from agent_picks p join agents a on a.id = p.agent_id
                where p.owner = uid and p.role_id = rid and p.created_at <= vat) $$;
revoke all on function public.is_assisted_vote(uuid, bigint, timestamptz) from public, anon, authenticated;

create or replace view mart.votes_human as
  select v.* from votes v where not exists (select 1 from agent_picks p where p.owner = v.user_id and p.role_id = v.role_id and p.created_at <= v.created_at);
create or replace view mart.votes_assisted as
  select v.* from votes v where exists (select 1 from agent_picks p where p.owner = v.user_id and p.role_id = v.role_id and p.created_at <= v.created_at);

-- 기존 mart 뷰에서 votes 테이블 참조만 mart.votes_human으로 바꿔 다시 만듦(열과 행 단위는 그대로)
do $$
declare r record; d text; nd text;
begin
  for r in select c.relname, pg_get_viewdef(c.oid) d from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'mart' and c.relkind = 'v' and c.relname not in ('votes_human','votes_assisted') loop
    d := r.d;
    nd := regexp_replace(d, '([( ])votes (v[_0-9]*)', '\1mart.votes_human \2', 'g');
    if nd <> d then execute format('create or replace view mart.%I as %s', r.relname, nd); end if;
  end loop;
end $$;

-- 1) AI 도움 표와 사람 단독 표의 배역별 선택 차이
create or replace view mart.agent_assisted_pref as
  with v as (select v.user_id, v.role_id, v.candidate_id, public.is_assisted_vote(v.user_id, v.role_id, v.created_at) ast
             from votes v where not is_test_user(v.user_id)),
  g as (select role_id, candidate_id, count(*) filter (where not ast) human_votes, count(*) filter (where ast) assisted_votes,
          count(distinct user_id) filter (where not ast) human_users, count(distinct user_id) filter (where ast) assisted_users from v group by 1, 2)
  select r.id role_id, t.title, t.cat, r.ch, c.id candidate_id, c.person_id, c.name actor,
    g.human_votes, g.assisted_votes,
    round(g.human_votes::numeric / nullif(sum(g.human_votes) over (partition by g.role_id), 0) * 100, 1) human_share,
    round(g.assisted_votes::numeric / nullif(sum(g.assisted_votes) over (partition by g.role_id), 0) * 100, 1) assisted_share,
    (sum(g.human_users) over (partition by g.role_id) + sum(g.assisted_users) over (partition by g.role_id))::bigint users
  from g join candidates c on c.id = g.candidate_id join roles r on r.id = g.role_id join topics t on t.id = r.topic_id;

-- 2) 같은 배역에서 AI 추천 적중과 팬 1위(사람 단독 표) 적중 비교, 발표된 배역만
create or replace view mart.ai_vs_fan_forecast as
  with h as (select role_id, candidate_id, count(*) n from votes v where not is_test_user(v.user_id) and not public.is_assisted_vote(v.user_id, v.role_id, v.created_at) group by 1, 2),
  ht as (select distinct on (role_id) role_id, candidate_id, n, sum(n) over (partition by role_id) tot from h order by role_id, n desc),
  ap as (select p.role_id, c.name, p.agent_id from agent_picks p join agents a on a.id = p.agent_id join candidates c on c.id = p.candidate_id where not is_test_user(a.owner)),
  aq as (select role_id, count(distinct agent_id) agents, (array_agg(name order by cnt desc))[1] ai_top
         from (select role_id, name, agent_id, count(*) over (partition by role_id, cs_norm(name)) cnt from ap) z group by role_id)
  select r.id role_id, t.title, t.cat, r.ch, r.actor actual_actor, r.announced_at,
    fc.name fan_top, ht.tot human_voters, coalesce(cs_norm(fc.name) = cs_norm(r.actor), false) fan_matched,
    aq.ai_top, coalesce(aq.agents, 0) agents,
    (select count(*) from ap where ap.role_id = r.id and cs_norm(ap.name) = cs_norm(r.actor)) ai_hits,
    round((select count(*) from ap where ap.role_id = r.id and cs_norm(ap.name) = cs_norm(r.actor))::numeric / nullif(aq.agents, 0) * 100, 1) ai_hit_pct,
    coalesce(ht.tot, 0) users
  from roles r join topics t on t.id = r.topic_id
  left join ht on ht.role_id = r.id left join candidates fc on fc.id = ht.candidate_id left join aq on aq.role_id = r.id
  where r.actor is not null and r.stage in ('cast','airing');

-- 3) 검토 보도(roles.rumor_at) 앞뒤 시간대별 팬 선택 변화. 보도된 배우 득표 비율을 AI 소문 알림을 받은 팀과 아닌 사람으로 나눔
create or replace view mart.rumor_response as
  with rs as (select distinct on (s.role_id) s.role_id, s.name rumored from cast_signal s
              where s.role_id is not null and s.stage = 'rumor' and coalesce(s.status,'') <> 'rejected' order by s.role_id, s.created_at),
  v as (select v.user_id, v.role_id, c.name, v.created_at, r.rumor_at, rs.rumored,
          exists(select 1 from agent_alerts al where al.owner = v.user_id and al.role_id = v.role_id and al.at <= v.created_at) notified
        from votes v join roles r on r.id = v.role_id join rs on rs.role_id = v.role_id join candidates c on c.id = v.candidate_id
        where r.rumor_at is not null and not is_test_user(v.user_id)),
  b as (select *, case when created_at < rumor_at - interval '24 hours' then '1_24h+_before' when created_at < rumor_at then '2_0-24h_before'
                       when created_at < rumor_at + interval '6 hours' then '3_0-6h_after' when created_at < rumor_at + interval '24 hours' then '4_6-24h_after'
                       when created_at < rumor_at + interval '72 hours' then '5_1-3d_after' else '6_3d+_after' end bucket from v)
  select b.role_id, t.title, r.ch, b.rumored rumored_actor, r.rumor_at, b.bucket, case when b.notified then 'ai_notified' else 'other' end team,
    count(*) votes, count(*) filter (where cs_norm(b.name) = cs_norm(b.rumored)) rumored_votes,
    round(count(*) filter (where cs_norm(b.name) = cs_norm(b.rumored))::numeric / nullif(count(*), 0) * 100, 1) rumored_share,
    count(distinct b.user_id) users
  from b join roles r on r.id = b.role_id join topics t on t.id = r.topic_id
  group by b.role_id, t.title, r.ch, b.rumored, r.rumor_at, b.bucket, b.notified;

insert into mart.catalog(name, title, grain, measures, k_col, note) values
  ('agent_assisted_pref', 'AI 도움 표와 사람 단독 표 비교', '배역 x 후보', '사람 단독 표, AI 도움 표, 각 점유율, 참여 인원', 'users', 'AI 도움 표: 내 AI의 스카우트 리포트가 먼저 있던 표. 테스트 계정 제외'),
  ('ai_vs_fan_forecast', 'AI 추천 vs 팬 1위 적중', '발표된 배역', '실제 배우, 팬 1위(사람 단독 표), AI 추천 1위, 추천한 AI 수, AI 적중 수와 비율', 'users', 'users는 사람 단독 표 인원. 캐스팅 예측력 비교용'),
  ('rumor_response', '검토 보도 전후 팬 선택 변화', '배역 x 시간대 x 팀(AI 소문 알림 받음, 그 밖)', '표, 보도된 배우 득표, 점유율, 인원', 'users', '시간대 기준은 roles.rumor_at(첫 검토 보도). 알림은 AI 소문 레이더(agent_alerts)')
on conflict (name) do update set title = excluded.title, grain = excluded.grain, measures = excluded.measures, k_col = excluded.k_col, note = excluded.note;
update mart.catalog set note = coalesce(note,'') || case when coalesce(note,'') like '%사람 단독 표%' then '' else ' (12/8부터 사람 단독 표만, AI 도움 표 제외)' end
  where name in (select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'mart' and c.relkind = 'v' and pg_get_viewdef(c.oid) like '%votes_human%');
