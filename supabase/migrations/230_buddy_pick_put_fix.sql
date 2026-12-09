-- 230 (12/8): 229 buddy_pick_put의 ranks 정리에서 변수 n과 열 이름이 겹쳐 짝꿍 추천 저장이 모두 실패하던 것을 고침(열 이름 ord)
create or replace function public.buddy_pick_put(p_aid bigint, p_rid bigint, p_cid bigint, p_why text, p_model text, p_ms integer, p_ranks jsonb default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare o uuid; n int; rk jsonb := null;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select owner into o from agents where id = p_aid and provider = 'house' and revoked_at is null;
  if o is null then raise exception 'no buddy'; end if;
  if not exists(select 1 from candidates where id = p_cid and role_id = p_rid) then raise exception 'not a candidate'; end if;
  if not exists(select 1 from roles where id = p_rid and stage in ('dream','rumor') and role_open(id)) then raise exception 'closed'; end if;
  select count(*) into n from agent_picks where agent_id = p_aid and created_at > now() - interval '1 day';
  if n >= 3 then return jsonb_build_object('ok', false, 'why', 'daily_cap'); end if;
  if p_ranks is not null and jsonb_typeof(p_ranks) = 'array' then
    select coalesce(jsonb_agg(jsonb_build_object('cid', x.cid, 'why', x.w) order by x.ord), '[]') into rk from (
      select distinct on (cid) cid, w, ord from (select (e.value->>'candidate_id')::bigint cid, left(e.value->>'why', 80) w, e.ordinality ord
        from jsonb_array_elements(p_ranks) with ordinality e where jsonb_typeof(e.value) = 'object' and (e.value->>'candidate_id') ~ '^\d+$') s
      where cid <> p_cid and exists(select 1 from candidates c where c.id = s.cid and c.role_id = p_rid) order by cid, ord) x where x.ord <= 12;
    rk := (select coalesce(jsonb_agg(v), '[]') from (select v from jsonb_array_elements(rk) v limit 6) z);
  end if;
  insert into agent_picks(agent_id, owner, role_id, candidate_id, why, model, created_at, first_at, ranks)
  values (p_aid, o, p_rid, p_cid, left(p_why, 300), p_model, now(), now(), rk)
  on conflict (agent_id, role_id) do update set candidate_id = excluded.candidate_id, why = excluded.why, model = excluded.model, created_at = now(), ranks = coalesce(excluded.ranks, agent_picks.ranks);
  insert into agent_acts(agent_id, owner, tool, target, args) values (p_aid, o, 'ai_pick', 'role:' || p_rid, jsonb_build_object('house', true, 'model', p_model));
  insert into buddy_log(owner, agent_id, kind, model, ms) values (o, p_aid, 'pick', p_model, p_ms);
  return jsonb_build_object('ok', true);
end $function$;
revoke all on function public.buddy_pick_put(bigint, bigint, bigint, text, text, integer, jsonb) from public, anon, authenticated;
