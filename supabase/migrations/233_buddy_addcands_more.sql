-- 233 (12/8): 새 후보 모드 보조 함수. 짝꿍 맥락 가벼운 판(배역 목록과 덱 우선 표시를 건드리지 않음), 유저별 하루 새 후보 호출 수,
-- 후보군에 태어난 해(배역 나이와 맞추기)
create or replace function public.buddy_ctx_lite(p_owner uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare a agents;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into a from agents where owner = p_owner and provider = 'house' and revoked_at is null;
  if a.id is null or _ext_agent_on(p_owner) then return null; end if;
  return jsonb_build_object(
    'agent', jsonb_build_object('id', a.id, 'name', a.name, 'model', coalesce(a.model, (select id from buddy_models where is_default limit 1))),
    'nick', (select nickname from profiles where id = p_owner),
    'learn', _buddy_learn(p_owner),
    'taste', jsonb_build_object(
      'fans', (select coalesce(jsonb_agg(pe.name), '[]') from fan_follows f join people pe on pe.id = f.person_id where f.user_id = p_owner),
      'recent', (select coalesce(jsonb_agg(x), '[]') from (select jsonb_build_object('work', t.title, 'role', r.ch, 'pick', c.name) x
                  from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id join candidates c on c.id = v.candidate_id
                  where v.user_id = p_owner order by v.created_at desc limit 12) z)));
end $function$;
revoke all on function public.buddy_ctx_lite(uuid) from public, anon, authenticated;
grant execute on function public.buddy_ctx_lite(uuid) to service_role;

create or replace function public.buddy_addcands_used(p_owner uuid) returns int language sql stable security definer set search_path to 'public' as $function$
  select count(*)::int from buddy_log where owner = p_owner and kind = 'addcands' and at > now() - interval '1 day' $function$;
revoke all on function public.buddy_addcands_used(uuid) from public, anon, authenticated;
grant execute on function public.buddy_addcands_used(uuid) to service_role;

do $$ declare d text;
begin
  d := pg_get_functiondef('public.buddy_addcands_src(uuid,bigint)'::regprocedure);
  if position($o$select jsonb_build_object('id', p.id, 'name', p.name,$o$ in d) = 0 then raise exception 'buddy_addcands_src 정의가 예상과 달라요'; end if;
  execute replace(d, $o$select jsonb_build_object('id', p.id, 'name', p.name,$o$, $n$select jsonb_build_object('id', p.id, 'name', p.name, 'born', extract(year from coalesce(p.birth, pe.birth))::int,$n$);
end $$;

-- 233 덧붙임: 덱의 "다른 후보 순서" 시트용. 내 AI가 이 배역에 남긴 순서와 후보 목록(외부 AI가 우선, 짝꿍은 외부 AI가 없을 때만)
create or replace function public.my_ai_cands(p_rid bigint) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with u as (select auth.uid() uid),
  p as (select p.*, a.name agent from agent_picks p join agents a on a.id = p.agent_id
        where p.owner = (select uid from u) and p.role_id = p_rid and a.revoked_at is null
          and (a.provider <> 'house' or not _ext_agent_on(p.owner))
        order by (a.provider = 'house'), p.created_at desc limit 1)
  select case when (select uid from u) is null or not exists(select 1 from p) then null else
    (select jsonb_build_object('rid', p_rid, 'aid', p.agent_id, 'agent', p.agent, 'cid', p.candidate_id,
       'pick', (select name from candidates where id = p.candidate_id), 'why', p.why,
       'ch', r.ch, 'title', t.title,
       'ranked', jsonb_array_length(coalesce(p.ranks,'[]'::jsonb)) > 0,
       'cands', _ai_cands(p.owner, p_rid, p.candidate_id, p.ranks))
     from p join roles r on r.id = p.role_id join topics t on t.id = r.topic_id) end
$$;
revoke all on function public.my_ai_cands(bigint) from public, anon;
grant execute on function public.my_ai_cands(bigint) to authenticated;
