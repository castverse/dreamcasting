-- 228 (12/8 David): AI 추천함 수정 시트. AI가 추천 다음 후보 순서와 한 줄 이유(ranks)를 남기고,
-- 추천함은 AI 추천을 맨 위, 그다음 AI 순서, AI 순서가 없으면 내 최애, 전에 고른 배우, 이 배역 득표 순으로 후보를 돌려줌
alter table agent_picks add column if not exists ranks jsonb;

drop function if exists public.mcp_ai_pick(bigint, bigint, bigint, text);
create function public.mcp_ai_pick(aid bigint, rid bigint, cid bigint, why text, ranking jsonb default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare o uuid; st text; rk jsonb := null; e jsonb; x bigint; w text; seen bigint[] := array[cid]; n int := 0;
begin
  select owner into o from agents where id = aid;
  select stage into st from roles where id = rid;
  if st is null or st not in ('dream','rumor') then raise exception '이미 마감된 배역이에요'; end if;
  if not exists(select 1 from candidates where id = cid and role_id = rid) then raise exception '이 배역의 후보가 아니에요'; end if;
  if ranking is not null and jsonb_typeof(ranking) = 'array' then
    rk := '[]'::jsonb;
    for e in select value from jsonb_array_elements(ranking) loop
      exit when n >= 6;
      if jsonb_typeof(e) = 'number' then x := (e #>> '{}')::bigint; w := null;
      elsif jsonb_typeof(e) = 'object' then x := coalesce(nullif(e->>'candidate_id',''), nullif(e->>'cid',''), nullif(e->>'id',''))::bigint; w := left(coalesce(e->>'why', e->>'reason', ''), 80);
      else continue; end if;
      if x is null or x = any(seen) or not exists(select 1 from candidates where id = x and role_id = rid) then continue; end if;
      seen := seen || x; n := n + 1;
      rk := rk || jsonb_build_array(jsonb_build_object('cid', x, 'why', nullif(w, '')));
    end loop;
  end if;
  insert into agent_picks(agent_id, owner, role_id, candidate_id, why, ranks) values (aid, o, rid, cid, left(why, 300), rk)
  on conflict (agent_id, role_id) do update set candidate_id = excluded.candidate_id, why = excluded.why, created_at = now(),
    ranks = coalesce(excluded.ranks, agent_picks.ranks);
  return jsonb_build_object('ok', true, 'ranked', coalesce(jsonb_array_length(rk), 0),
    'note', 'AI 예상으로만 저장했어요. 판 표는 주인이 직접 골라야 해요' || case when rk is null then '. ranking(추천 다음 후보 순서, 각 한 줄 이유)을 함께 주면 주인의 추천함에서 그 순서로 보여요' else '' end);
end $function$;
revoke all on function public.mcp_ai_pick(bigint, bigint, bigint, text, jsonb) from public, anon, authenticated;
grant execute on function public.mcp_ai_pick(bigint, bigint, bigint, text, jsonb) to service_role;

-- 추천함 후보 순서
create or replace function public._ai_cands(p_owner uuid, p_rid bigint, p_pick bigint, p_ranks jsonb)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with rk as (select (r.value->>'cid')::bigint cid, r.ordinality::int n, r.value->>'why' w from jsonb_array_elements(coalesce(p_ranks,'[]'::jsonb)) with ordinality r(value, ordinality)),
  c as (select c.id, c.name, c.person_id,
          rk.n, rk.w,
          exists(select 1 from fan_follows f where f.user_id = p_owner and c.person_id is not null and f.person_id = c.person_id) fan,
          (select count(*) from votes v join candidates c2 on c2.id = v.candidate_id where v.user_id = p_owner and v.role_id <> p_rid
             and ((c.person_id is not null and c2.person_id = c.person_id) or c2.name = c.name)) past,
          (select count(*) from votes v where v.candidate_id = c.id) vn
        from candidates c left join rk on rk.cid = c.id where c.role_id = p_rid)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'r', n, 'w', w,
           'f', case when id = p_pick then null when fan then '내 최애' when past > 0 then '전에 고른 배우' else null end, 'v', vn)
         order by (id = p_pick) desc, n nulls last, fan desc, past desc, vn desc, id), '[]'::jsonb) from c $function$;
revoke all on function public._ai_cands(uuid, bigint, bigint, jsonb) from public, anon, authenticated;

do $$ declare d text; o text := $o$'cands', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.id), '[]') from candidates c where c.role_id = r1.role_id))$o$;
begin
  d := pg_get_functiondef('public.ai_inbox'::regproc);
  if position(o in d) = 0 then raise exception 'ai_inbox 정의가 예상과 달라요'; end if;
  d := replace(d, o, $n$'cands', _ai_cands(r1.owner, r1.role_id, r1.candidate_id, r1.ranks), 'ranked', coalesce(jsonb_array_length(r1.ranks), 0) > 0)$n$);
  execute d;
end $$;
