-- 232 (12/8 밀린 기술 부채, 보조 에이전트 C)
-- 1) buddy_model_stats: 결정(agent_decisions)을 그 결정의 agent_id로 묶음(같은 배역에 외부 AI와 짝꿍 추천이 둘 다 있으면 섞이던 것)
do $$ declare d text;
begin
  d := pg_get_functiondef('public.buddy_model_stats'::regproc);
  if position('join agent_picks p on p.owner = d.owner and p.role_id = d.ref_id join agents a' in d) = 0 then raise exception 'buddy_model_stats 정의가 예상과 달라요'; end if;
  d := replace(d, 'join agent_picks p on p.owner = d.owner and p.role_id = d.ref_id join agents a', 'join agent_picks p on p.owner = d.owner and p.role_id = d.ref_id and p.agent_id = d.agent_id join agents a');
  execute d;
end $$;

-- 2) AI 도움 표: AI 추천이 처음 나온 시각(first_at) 기준. 같은 배역에 추천을 다시 해도(created_at 갱신) 그 전에 낸 표가 사람 단독으로 바뀌지 않게
create or replace function public.is_assisted_vote(uid uuid, rid bigint, vat timestamptz) returns boolean
 language sql stable security definer set search_path to 'public' as $function$
  select exists(select 1 from agent_picks p join agents a on a.id = p.agent_id
                where p.owner = uid and p.role_id = rid and coalesce(p.first_at, p.created_at) <= vat) $function$;
revoke all on function public.is_assisted_vote(uuid, bigint, timestamptz) from public, anon, authenticated;
create or replace view mart.votes_human as
  select v.* from votes v where not exists (select 1 from agent_picks p where p.owner = v.user_id and p.role_id = v.role_id and coalesce(p.first_at, p.created_at) <= v.created_at);
create or replace view mart.votes_assisted as
  select v.* from votes v where exists (select 1 from agent_picks p where p.owner = v.user_id and p.role_id = v.role_id and coalesce(p.first_at, p.created_at) <= v.created_at);

-- 3) ai_vs_fan_forecast: 우리 짝꿍(house)은 모두 같은 모델이라 "여러 AI의 예측"에서 뺌(외부 AI만). 짝꿍 모델 성적은 buddy_model_stats로
do $$ declare d text;
begin
  d := pg_get_viewdef('mart.ai_vs_fan_forecast'::regclass);
  if position('WHERE (NOT is_test_user(a.owner))' in d) = 0 then raise exception 'ai_vs_fan_forecast 정의가 예상과 달라요'; end if;
  d := replace(d, 'WHERE (NOT is_test_user(a.owner))', 'WHERE (NOT is_test_user(a.owner)) AND (a.provider <> ''house'')');
  execute 'create or replace view mart.ai_vs_fan_forecast as ' || d;
end $$;

-- 4) agent_decide: AI가 둘 이상일 때 어떤 AI 추천에 대한 결정인지 지정하는 agent_decide_aid(p_aid 먼저). agent_decide는 그대로 두고(가장 최근 추천) 같은 본문을 부름
create or replace function public.agent_decide_aid(p_aid bigint, p_kind text, p_ref bigint, p_decision text, p_cid bigint default null, p_side text default null, p_reason text default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := me(); aid bigint; ac bigint;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_kind not in ('pick','predict') or p_decision not in ('accepted','edited','rejected') then raise exception '잘못된 요청이에요'; end if;
  if p_reason is not null and p_reason not in ('결이 달라','이 배우는 그만','더 신인으로','원작 이미지와 달라','그냥 넘길래') then p_reason := null; end if;
  if p_kind = 'pick' then
    select p.agent_id, p.candidate_id into aid, ac from agent_picks p join agents a on a.id = p.agent_id
     where p.owner = u and p.role_id = p_ref and a.revoked_at is null and (p_aid is null or p.agent_id = p_aid) order by p.created_at desc limit 1;
    if aid is null then raise exception '내 AI 추천이 없는 배역이에요'; end if;
    if p_decision = 'accepted' then p_cid := ac; end if;
    if p_decision in ('accepted','edited') then
      if p_cid is null or not exists(select 1 from candidates where id = p_cid and role_id = p_ref) then raise exception '이 배역의 후보가 아니에요'; end if;
      perform cast_vote_src(p_ref, p_cid, 'ai');
    end if;
  else
    select p.agent_id into aid from agent_predicts p join agents a on a.id = p.agent_id
     where p.owner = u and p.market_id = p_ref and a.revoked_at is null and (p_aid is null or p.agent_id = p_aid) order by p.created_at desc limit 1;
    if aid is null then raise exception '내 AI 촉이 없는 촉이에요'; end if;
  end if;
  insert into agent_decisions(owner, kind, ref_id, agent_id, decision, cid, side, reason) values (u, p_kind, p_ref, aid, p_decision, p_cid, p_side, p_reason)
  on conflict (owner, kind, ref_id) do update set decision = excluded.decision, cid = excluded.cid, side = excluded.side, agent_id = excluded.agent_id, reason = excluded.reason, at = now();
  return jsonb_build_object('ok', true, 'cid', p_cid, 'aid', aid);
end $function$;
grant execute on function public.agent_decide_aid(bigint, text, bigint, text, bigint, text, text) to anon, authenticated;

create or replace function public.agent_decide(p_kind text, p_ref bigint, p_decision text, p_cid bigint default null, p_side text default null, p_reason text default null)
 returns jsonb language sql security definer set search_path to 'public' as $function$
  select public.agent_decide_aid(null, p_kind, p_ref, p_decision, p_cid, p_side, p_reason) $function$;
