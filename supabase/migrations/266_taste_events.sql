-- 266 통합 행동 기록 뷰 taste_events (#33 5단계, 설계 문서 dreamcasting/taste-profiling-2026-12-09.md 9장)
-- 등급 C 기술. 새 뷰 1개, 설정 줄 2개(스위치 taste_events 꺼짐, 가중치 taste_event_w). 기존 표와 함수는 건드리지 않음
-- 번호: 적용 직전 git fetch 후 마지막 번호 다음으로 다시 확인. 적용 직전 app_config에 두 키가 없는지 확인(있으면 down이 원래 줄까지 지움)
--
-- 한 형식: (user_id, signal, entity, entity_id, role_id, cand_id, w, at, src, reason, guest)
--   signal    entity  entity_id(배우)      기본 가중치  출처 표
--   vote      actor   고른 후보             1.0   votes (src: ai_seen이면 'ai_seen', 아니면 'human')
--   cand_add  actor   올린 후보             0.5   candidates.proposed_by. add_candidate가 내 표도 함께 넣으므로(vote 1.0) 합쳐 1.5
--   vs_win    actor   이긴 후보             0.5   vs_log kind role
--   vs_lose   actor   진 후보              -0.2   vs_log kind role
--   vs_bad    actor   두 후보 각각         -0.2   vs_log kind role, bad("둘 다 아님", meta.a와 meta.b)
--     VS 한판 한 번 탭은 vs_log와 duel_votes에 함께 남으므로 duel_votes는 읽지 않음(두 번 세지 않게)
--   ai_accept actor   AI 추천 후보          0.0   agent_decisions pick accepted(표가 이미 vote로 들어가므로 0, 맥락 기록용)
--   ai_edit   actor   AI 추천 후보         -0.2   agent_decisions pick edited(유저가 다른 후보를 골랐음, 고른 쪽은 vote)
--   ai_skip   actor   AI 추천 후보         -0.3   agent_decisions pick rejected 등 나머지(reason에 넘긴 이유 칩)
--     AI 추천 후보는 accepted면 cid, 아니면 agent_picks(같은 AI, 주인, 배역)의 candidate_id(넘길 때는 cid가 비어 있음).
--     agent_picks는 다시 추천하면 덮어쓰므로 결정 시각 전에 만든 추천일 때만 씀(아니면 그 줄은 뺌)
--   fan       actor   person_id             2.0   fan_follows(최애)
--   quiz, ai_import  user  null            0.0   user_taste_src(status ok만. 내용은 복사하지 않고 있다는 사실과 시각만)
-- 배우 줄은 후보에 person_id가 있는 것만(이름만 있는 후보는 뺌)
-- 가중치는 app_config taste_event_w의 같은 이름 키가 숫자면 그 값(코드 변경 없이 조정, 숫자가 아니면 기본값)
-- 제외: 테스트 계정(profiles.test_tag가 있고 'anon'이 아닌 것, .test 이메일), AI 회원(member_kind agent), 비로그인 기록(user_id 없음)
--   게스트(test_tag 'anon')는 실제 사람이라 넣고 guest 열로 구분(mart의 is_test_user는 게스트도 빼므로, mart로 넘길 때는 guest를 빼고 씀)
-- 읽기: service role과 postgres만. 뷰는 소유자(postgres) 권한으로 실행되어 RLS와 auth.users를 거치지 않으므로(의도)
--   service_role 말고는 절대 grant 하지 않음. 이 뷰를 drop 후 다시 만들면 기본 권한이 anon, authenticated에 다시 붙으니 revoke를 꼭 다시 넣을 것
-- 스위치 taste_events가 꺼져 있으면 0줄. 7단계(유저 벡터)와 #32 4단계가 이 뷰를 읽게 될 때 켬

insert into public.app_config(k, v) values
  ('taste_events', '{"on": false}'::jsonb),
  ('taste_event_w', '{"vote":1.0,"cand_add":0.5,"vs_win":0.5,"vs_lose":-0.2,"vs_bad":-0.2,"ai_accept":0,"ai_edit":-0.2,"ai_skip":-0.3,"fan":2.0,"quiz":0,"ai_import":0}'::jsonb)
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
  select c.proposed_by, 'cand_add', 'actor', c.person_id, c.role_id, c.id, c.created_at, 'human', null, 0.5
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
  select l.user_id, 'vs_bad', 'actor', c.person_id, l.role_id, c.id, l.at, 'human', null, -0.2
    from public.vs_log l
    cross join lateral (values (l.meta->>'a'), (l.meta->>'b')) m(x)
    join public.candidates c on m.x ~ '^[0-9]{1,18}$' and c.id = m.x::bigint and c.role_id = l.role_id
   where l.kind = 'role' and l.user_id is not null and coalesce(l.bad, false)
  union all
  select a.owner,
         case a.decision when 'accepted' then 'ai_accept' when 'edited' then 'ai_edit' else 'ai_skip' end,
         'actor', c.person_id, a.ref_id, c.id, a.at, 'ai', a.reason,
         case a.decision when 'accepted' then 0 when 'edited' then -0.2 else -0.3 end
    from public.agent_decisions a
    left join public.agent_picks ap on ap.agent_id = a.agent_id and ap.owner = a.owner and ap.role_id = a.ref_id
                                    and ap.created_at <= a.at  -- 결정 뒤에 AI가 다시 추천해 덮어쓴 후보에는 붙이지 않음
    join public.candidates c on c.id = case when a.decision = 'accepted' then coalesce(a.cid, ap.candidate_id) else ap.candidate_id end
   where a.kind = 'pick'
     and not (a.decision = 'edited' and ap.candidate_id is not distinct from a.cid)
  union all
  select f.user_id, 'fan', 'actor', f.person_id, null::bigint, null::bigint, f.created_at, 'human', null, 2.0
    from public.fan_follows f
  union all
  select s.user_id, s.src, 'user', null::bigint, null::bigint, null::bigint, s.at,
         case when s.src = 'ai_import' then 'ai' else 'human' end, null, 0
    from public.user_taste_src s where s.status = 'ok' and s.data is not null
)
select e.user_id, e.signal, e.entity, e.entity_id, e.role_id, e.cand_id,
       case when (cfg.w->>e.signal) ~ '^-?[0-9]+(\.[0-9]+)?$' then (cfg.w->>e.signal)::numeric else e.w0 end as w,
       e.at, e.src, e.reason,
       coalesce(p.test_tag = 'anon', false) as guest
  from ev e
  cross join cfg
  join public.profiles p on p.id = e.user_id
 where cfg.on_
   and (e.entity <> 'actor' or e.entity_id is not null)
   and (p.test_tag is null or p.test_tag = 'anon')
   and coalesce(p.member_kind, 'human') <> 'agent'
   and not exists (select 1 from auth.users u where u.id = e.user_id and u.email like '%.test');

revoke all on public.taste_events from public, anon, authenticated;
grant select on public.taste_events to service_role;

comment on view public.taste_events is '통합 행동 기록(#33 5단계). 스위치 taste_events, 가중치 taste_event_w. 테스트, AI 회원 제외. 소유자 권한으로 실행되므로 service role 말고는 grant 금지, 다시 만들면 revoke 다시';
