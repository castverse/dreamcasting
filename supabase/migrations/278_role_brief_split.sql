-- 12/11 해자 보호 보강: 지금 배포된 Edge Function mcp(market_data 이전 판)가 부르는 mcp_role_brief(rid)에서도 득표율을 뺌.
-- 득표율이 든 원본은 _role_brief_full(rid, 서버 전용): buddy_brief(우리 서버 AI 근거)와 mcp_role_brief_for(주인이 고른 배역만)가 씀
create or replace function public._role_brief_full(rid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('role_id', r.id, 'work', t.title, 'work_info', t.info, 'role', r.ch, 'about', r.descr, 'stage', r.stage, 'actor', r.actor,
    'rumor_at', r.rumor_at, 'url', 'https://castverse.app/#' || t.id,
    'candidates', (select coalesce(jsonb_agg(jsonb_build_object('candidate_id', c.id, 'name', c.name, 'why', c.pick_why,
        'share', round(100.0 * coalesce((select sum(weight) from votes v where v.candidate_id = c.id),0) / nullif((select sum(weight) from votes v where v.role_id = r.id),0)),
        'rumor', exists(select 1 from cast_signal s where s.role_id = r.id and s.stage = 'rumor' and cs_norm(s.name) = cs_norm(c.name))) order by c.id), '[]') from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed')))
  from roles r join topics t on t.id = r.topic_id where r.id = rid $$;
revoke all on function public._role_brief_full(bigint) from public, anon, authenticated;
grant execute on function public._role_brief_full(bigint) to service_role;

do $d$ declare s text := pg_get_functiondef('public.buddy_brief(bigint, text)'::regprocedure);
begin
  if position('mcp_role_brief(p_rid)' in s) = 0 then raise exception 'buddy_brief 호출 모양이 다름'; end if;
  execute replace(s, 'mcp_role_brief(p_rid)', '_role_brief_full(p_rid)');
end $d$;

create or replace function public.mcp_role_brief(rid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select b || jsonb_build_object('candidates', (select coalesce(jsonb_agg(c - 'share' order by i), '[]') from jsonb_array_elements(b->'candidates') with ordinality e(c, i)))
  from (select _role_brief_full(rid) b) x where b is not null $$;

create or replace function public.mcp_role_brief_for(aid bigint, rid bigint) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); b jsonb := _role_brief_full(rid); voted boolean;
begin
  if b is null then return jsonb_build_object('ok', false, 'note', '배역을 찾지 못했어요'); end if;
  voted := o is not null and exists(select 1 from votes v where v.role_id = rid and v.user_id = o)
    and coalesce((select member_kind from profiles where id = o), '') <> 'agent';
  if not voted then
    b := b || jsonb_build_object('candidates', (select coalesce(jsonb_agg(c - 'share' order by i), '[]') from jsonb_array_elements(b->'candidates') with ordinality e(c, i)),
      'share_note', '득표율은 주인이 이 배역을 고른 뒤에 보여요');
  end if;
  return b;
end $$;
