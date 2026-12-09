-- 229 (12/8 David): 짝꿍이 유저만의 짝꿍으로 자람. "클로디가 아는 나"(buddy_notes), 넘긴 이유(agent_decisions.reason),
-- 짝꿍 프롬프트에 노트, 결정 기록, 직접 올린 배우를 넣고, 추천 다음 순서(ranks)도 저장
create table if not exists buddy_notes (
  owner uuid primary key references auth.users(id) on delete cascade,
  lines jsonb not null default '[]',      -- AI가 쓴 줄 [{id,t,src}]
  mine jsonb not null default '[]',       -- 유저가 직접 쓴 줄 [{id,t}]
  hidden jsonb not null default '[]',     -- 유저가 지운 AI 줄 문장(다시 쓰지 않게)
  built_at timestamptz,
  updated_at timestamptz not null default now());
alter table buddy_notes enable row level security;
alter table agent_decisions add column if not exists reason text;

-- 넘긴 이유
drop function if exists public.agent_decide(text, bigint, text, bigint, text);
create function public.agent_decide(p_kind text, p_ref bigint, p_decision text, p_cid bigint default null, p_side text default null, p_reason text default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := me(); aid bigint; ac bigint;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_kind not in ('pick','predict') or p_decision not in ('accepted','edited','rejected') then raise exception '잘못된 요청이에요'; end if;
  if p_reason is not null and p_reason not in ('결이 달라','이 배우는 그만','더 신인으로','원작 이미지와 달라','그냥 넘길래') then p_reason := null; end if;
  if p_kind = 'pick' then
    select p.agent_id, p.candidate_id into aid, ac from agent_picks p join agents a on a.id = p.agent_id where p.owner = u and p.role_id = p_ref and a.revoked_at is null order by p.created_at desc limit 1;
    if aid is null then raise exception '내 AI 추천이 없는 배역이에요'; end if;
    if p_decision = 'accepted' then p_cid := ac; end if;
    if p_decision in ('accepted','edited') then
      if p_cid is null or not exists(select 1 from candidates where id = p_cid and role_id = p_ref) then raise exception '이 배역의 후보가 아니에요'; end if;
      perform cast_vote_src(p_ref, p_cid, 'ai');
    end if;
  else
    select p.agent_id into aid from agent_predicts p join agents a on a.id = p.agent_id where p.owner = u and p.market_id = p_ref and a.revoked_at is null order by p.created_at desc limit 1;
    if aid is null then raise exception '내 AI 촉이 없는 촉이에요'; end if;
  end if;
  insert into agent_decisions(owner, kind, ref_id, agent_id, decision, cid, side, reason) values (u, p_kind, p_ref, aid, p_decision, p_cid, p_side, p_reason)
  on conflict (owner, kind, ref_id) do update set decision = excluded.decision, cid = excluded.cid, side = excluded.side, agent_id = excluded.agent_id, reason = excluded.reason, at = now();
  return jsonb_build_object('ok', true, 'cid', p_cid);
end $function$;
grant execute on function public.agent_decide(text, bigint, text, bigint, text, text) to anon, authenticated;

-- 추천 다음 순서
drop function if exists public.buddy_pick_put(bigint, bigint, bigint, text, text, integer);
create function public.buddy_pick_put(p_aid bigint, p_rid bigint, p_cid bigint, p_why text, p_model text, p_ms integer, p_ranks jsonb default null)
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
    select coalesce(jsonb_agg(jsonb_build_object('cid', x.cid, 'why', x.w) order by x.n), '[]') into rk from (
      select distinct on (cid) cid, w, n from (select (e.value->>'candidate_id')::bigint cid, left(e.value->>'why', 80) w, e.ordinality n
        from jsonb_array_elements(p_ranks) with ordinality e where jsonb_typeof(e.value) = 'object' and (e.value->>'candidate_id') ~ '^\d+$') s
      where cid <> p_cid and exists(select 1 from candidates c where c.id = s.cid and c.role_id = p_rid) order by cid, n) x where x.n <= 12;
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
grant execute on function public.buddy_pick_put(bigint, bigint, bigint, text, text, integer, jsonb) to service_role;

-- 짝꿍이 읽는 나: 노트 + 결정 기록 + 직접 올린 배우 + 새 신호 수
create or replace function public._buddy_learn(p_owner uuid)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with bn as (select * from buddy_notes where owner = p_owner)
  select jsonb_build_object(
    'notes', coalesce((select jsonb_agg(l->>'t') from bn, jsonb_array_elements(bn.lines) l where not (bn.hidden ? (l->>'t'))), '[]'::jsonb)
             || coalesce((select jsonb_agg('유저가 직접: ' || (l->>'t')) from bn, jsonb_array_elements(bn.mine) l), '[]'::jsonb),
    'hidden', coalesce((select hidden from bn), '[]'::jsonb),
    'feedback', coalesce((select jsonb_agg(x order by at desc) from (
        select d.at, jsonb_build_object('work', t.title, 'role', r.ch, 'ai_pick', c0.name,
          'decision', case d.decision when 'accepted' then '그대로 고름' when 'edited' then '다른 배우로 바꿈' else '넘김' end,
          'chose', c1.name, 'reason', d.reason) x
        from agent_decisions d join roles r on r.id = d.ref_id join topics t on t.id = r.topic_id
        join agent_picks p on p.owner = d.owner and p.role_id = d.ref_id and p.agent_id = d.agent_id
        left join candidates c0 on c0.id = p.candidate_id left join candidates c1 on c1.id = d.cid
        where d.owner = p_owner and d.kind = 'pick' order by d.at desc limit 20) z), '[]'::jsonb),
    'added', coalesce((select jsonb_agg(x) from (select jsonb_build_object('work', t.title, 'role', r.ch, 'actor', c.name) x
        from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
        where c.proposed_by = p_owner order by c.created_at desc limit 10) z), '[]'::jsonb),
    'signals', (select count(*) from votes v where v.user_id = p_owner and v.created_at > coalesce((select built_at from bn), '-infinity'))
             + (select count(*) from agent_decisions d where d.owner = p_owner and d.at > coalesce((select built_at from bn), '-infinity')),
    'built_at', (select built_at from bn)) $function$;
revoke all on function public._buddy_learn(uuid) from public, anon, authenticated;

do $$ declare d text; o text := $o$'taste', jsonb_build_object($o$;
begin
  d := pg_get_functiondef('public.buddy_ctx'::regproc);
  if position(o in d) = 0 then raise exception 'buddy_ctx 정의가 예상과 달라요'; end if;
  d := replace(d, o, $n$'learn', _buddy_learn(p_owner),
    'taste', jsonb_build_object($n$);
  execute d;
end $$;

create or replace function public.buddy_notes_put(p_owner uuid, p_lines jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare L jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', 'a' || n, 't', left(t, 80), 'src', left(coalesce(s, ''), 60)) order by n), '[]') into L
  from (select e.ordinality n, e.value->>'t' t, e.value->>'src' s from jsonb_array_elements(coalesce(p_lines,'[]')) with ordinality e
        where length(coalesce(e.value->>'t','')) between 4 and 80 limit 6) z;
  insert into buddy_notes(owner, lines, built_at, updated_at) values (p_owner, L, now(), now())
  on conflict (owner) do update set lines = excluded.lines, built_at = now(), updated_at = now();
  return jsonb_build_object('ok', true, 'n', jsonb_array_length(L));
end $function$;
revoke all on function public.buddy_notes_put(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.buddy_notes_put(uuid, jsonb) to service_role;

-- 나 탭 "클로디가 아는 나"
create or replace function public.my_buddy_notes()
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with u as (select me() uid), bn as (select b.* from buddy_notes b, u where b.owner = u.uid),
  L as (select _buddy_learn((select uid from u)) x)
  select jsonb_build_object(
    'lines', coalesce((select jsonb_agg(l) from bn, jsonb_array_elements(bn.lines) l where not (bn.hidden ? (l->>'t'))), '[]'::jsonb),
    'mine', coalesce((select mine from bn), '[]'::jsonb),
    'built_at', (select built_at from bn),
    'signals', (select (x->>'signals')::int from L),
    'learned', (select count(*) from votes v, u where v.user_id = u.uid) + (select count(*) from agent_decisions d, u where d.owner = u.uid)) $function$;
grant execute on function public.my_buddy_notes() to authenticated;

create or replace function public.buddy_notes_edit(p_op text, p_id text default null, p_text text default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := me(); t text;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  insert into buddy_notes(owner) values (u) on conflict (owner) do nothing;
  if p_op = 'hide' then
    select l->>'t' into t from buddy_notes b, jsonb_array_elements(b.lines) l where b.owner = u and l->>'id' = p_id;
    if t is null then raise exception '없는 줄이에요'; end if;
    update buddy_notes set hidden = case when hidden ? t then hidden else hidden || to_jsonb(t) end, updated_at = now() where owner = u;
  elsif p_op = 'add' then
    t := btrim(coalesce(p_text, ''));
    if length(t) < 4 or length(t) > 80 then raise exception '4~80자로 적어 주세요'; end if;
    update buddy_notes set mine = (select coalesce(jsonb_agg(x), '[]') from (select x from jsonb_array_elements(mine) x limit 7) z) || jsonb_build_array(jsonb_build_object('id', 'm' || floor(extract(epoch from now()))::bigint, 't', t)), updated_at = now() where owner = u;
  elsif p_op = 'del' then
    update buddy_notes set mine = (select coalesce(jsonb_agg(x), '[]') from jsonb_array_elements(mine) x where x->>'id' <> coalesce(p_id, '')), updated_at = now() where owner = u;
  else raise exception '잘못된 요청이에요'; end if;
  insert into buddy_queue(owner) values (u) on conflict do nothing;
  return my_buddy_notes();
end $function$;
grant execute on function public.buddy_notes_edit(text, text, text) to authenticated;
