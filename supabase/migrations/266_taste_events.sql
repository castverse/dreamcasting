-- 266 통합 행동 기록 뷰 taste_events (#33 5단계, 설계 문서 dreamcasting/taste-profiling-2026-12-09.md 9장)
-- 등급 C 기술. 새 뷰 1개, 설정 줄 2개(스위치 taste_events 꺼짐, 가중치 taste_event_w). 기존 표와 함수는 건드리지 않음
-- 번호: 적용 직전 git fetch 후 마지막 번호 다음으로 다시 확인
--
-- 한 형식: (user_id, signal, entity, entity_id, role_id, cand_id, w, at, src, reason)
--   signal   entity  entity_id        기본 가중치  출처 표
--   vote     actor   candidates.person_id  1.0   votes (src: ai_seen이면 'ai_seen', 아니면 'human')
--   cand_add actor   person_id             1.5   candidates.proposed_by (후보 직접 올리기)
--   vs_win   actor   이긴 후보 person_id   0.5   vs_log kind role (bad 제외)
--   vs_lose  actor   진 후보 person_id    -0.2   vs_log kind role
--   duel_win / duel_lose  0.5 / -0.2           duel_votes
--   ai_accept actor  0.0   agent_decisions pick accepted(표가 이미 vote로 들어가므로 0, 맥락 기록용)
--   ai_edit   actor  0.0   agent_decisions pick edited(cid는 유저가 고른 후보, 표가 vote로 들어감)
--   ai_skip   actor -0.3   agent_decisions pick rejected 등 나머지(reason에 넘긴 이유 칩)
--   fan      actor   fan_follows.person_id  2.0  (최애)
--   quiz, ai_import  user  null  0.0  user_taste_src(status ok만. 내용은 복사하지 않고 있다는 사실과 시각만)
-- 가중치는 app_config taste_event_w의 같은 이름 키가 있으면 그 값(코드 변경 없이 조정)
-- 제외: 테스트 계정(profiles.test_tag가 있고 'anon'이 아닌 것, .test 이메일), AI 회원(member_kind agent), 봇으로 표시된 VS 기록(bad)
--   게스트(test_tag 'anon')는 실제 사람이라 넣고 guest 열로 구분(mart의 is_test_user는 게스트도 빼므로, mart로 넘길 때는 guest를 빼고 씀)
-- 읽기: service role과 postgres만(anon, authenticated 권한 회수). 스위치 taste_events가 꺼져 있으면 0줄
-- 7단계(유저 벡터)와 #32 4단계가 이 뷰를 읽게 될 때 스위치를 켬

insert into public.app_config(k, v) values
  ('taste_events', '{"on": false}'::jsonb),
  ('taste_event_w', '{"vote":1.0,"cand_add":1.5,"vs_win":0.5,"vs_lose":-0.2,"duel_win":0.5,"duel_lose":-0.2,"ai_accept":0,"ai_edit":0,"ai_skip":-0.3,"fan":2.0,"quiz":0,"ai_import":0}'::jsonb)
on conflict (k) do nothing;

create or replace view public.taste_events as
with cfg as (
  select coalesce((select (c.v->>'on')::boolean from public.app_config c where c.k = 'taste_events'), false) as on_,
         coalesce((select c.v from public.app_config c where c.k = 'taste_event_w'), '{}'::jsonb) as w
),
ev as (
  select v.user_id, 'vote'::text signal, 'actor'::text entity, c.person_id entity_id, v.role_id, v.candidate_id cand_id,
         v.created_at at, case when v.ai_seen then 'ai_seen' else 'human' end src, null::text reason, 1.0::numeric w0
    from public.votes v join public.candidates c on c.id = v.candidate_id
  union all
  select c.proposed_by, 'cand_add', 'actor', c.person_id, c.role_id, c.id, c.created_at, 'human', null, 1.5
    from public.candidates c where c.proposed_by is not null
  union all
  select l.user_id, 'vs_win', 'actor', c.person_id, l.role_id, c.id, l.at, 'human', null, 0.5
    from public.vs_log l join public.candidates c on c.id = l.win and c.role_id = l.role_id
   where l.kind = 'role' and l.user_id is not null and not coalesce(l.bad, false)
  union all
  select l.user_id, 'vs_lose', 'actor', c.person_id, l.role_id, c.id, l.at, 'human', null, -0.2
    from public.vs_log l join public.candidates c on c.id = l.lose and c.role_id = l.role_id
   where l.kind = 'role' and l.user_id is not null and not coalesce(l.bad, false)
  union all
  select d.user_id, 'duel_win', 'actor', c.person_id, d.role_id, c.id, d.created_at, 'human', null, 0.5
    from public.duel_votes d join public.candidates c on c.id = d.winner and c.role_id = d.role_id
  union all
  select d.user_id, 'duel_lose', 'actor', c.person_id, d.role_id, c.id, d.created_at, 'human', null, -0.2
    from public.duel_votes d join public.candidates c on c.id = (case when d.winner = d.a then d.b else d.a end) and c.role_id = d.role_id
   where d.winner in (d.a, d.b)
  union all
  select a.owner,
         case a.decision when 'accepted' then 'ai_accept' when 'edited' then 'ai_edit' else 'ai_skip' end,
         'actor', c.person_id, a.ref_id, c.id, a.at, 'ai', a.reason,
         case a.decision when 'accepted' then 0 when 'edited' then 0 else -0.3 end
    from public.agent_decisions a join public.candidates c on c.id = a.cid
   where a.kind = 'pick'
  union all
  select f.user_id, 'fan', 'actor', f.person_id, null::bigint, null::bigint, f.created_at, 'human', null, 2.0
    from public.fan_follows f
  union all
  select s.user_id, s.src, 'user', null::bigint, null::bigint, null::bigint, s.at,
         case when s.src = 'ai_import' then 'ai' else 'human' end, null, 0
    from public.user_taste_src s where s.status = 'ok' and s.data is not null
)
select e.user_id, e.signal, e.entity, e.entity_id, e.role_id, e.cand_id,
       coalesce((cfg.w->>e.signal)::numeric, e.w0) as w,
       e.at, e.src, e.reason,
       coalesce(p.test_tag = 'anon', false) as guest
  from ev e
  cross join cfg
  join public.profiles p on p.id = e.user_id
 where cfg.on_
   and (p.test_tag is null or p.test_tag = 'anon')
   and coalesce(p.member_kind, 'human') <> 'agent'
   and not exists (select 1 from auth.users u where u.id = e.user_id and u.email like '%.test');

revoke all on public.taste_events from public, anon, authenticated;
grant select on public.taste_events to service_role;

comment on view public.taste_events is '통합 행동 기록(#33 5단계). 스위치 taste_events, 가중치 taste_event_w. 테스트, AI 회원, 봇 VS 제외. service role 전용';
