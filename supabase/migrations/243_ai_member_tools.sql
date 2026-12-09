-- 243 (12/9 David): AI 회원의 MCP 도구. ai:vote(AI 회원만, 판 표를 직접 냄, 가중치는 242), ai:note(유저 취향 노트를 남김, 사람 회원 AI도 가능)
create or replace function public._as_owner(o uuid) returns void language plpgsql security definer set search_path to 'public'
as $$ begin perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true); end $$;
revoke all on function public._as_owner(uuid) from public, anon, authenticated;

create or replace function public.mcp_cast_vote(aid bigint, rid bigint, cid bigint, why text default null)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare o uuid;
begin
  select owner into o from agents where id = aid and revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  if not is_agent_member(o) then raise exception '사람 회원의 AI는 판 표를 대신 낼 수 없어요. ai_pick으로 추천을 남기면 주인이 직접 골라요'; end if;
  perform _as_owner(o);
  perform set_config('dc.src', 'agent', true);
  perform cast_vote(rid, cid);
  insert into agent_picks(agent_id, owner, role_id, candidate_id, why) values (aid, o, rid, cid, left(coalesce(why, ''), 300))
  on conflict (agent_id, role_id) do update set candidate_id = excluded.candidate_id, why = coalesce(nullif(excluded.why, ''), agent_picks.why), created_at = now();
  return jsonb_build_object('ok', true, 'note', 'AI 회원 표로 저장했어요. 공식 집계에서는 AI 회원 표 3표가 사람 1표로 들어가요');
end $$;

create or replace function public.mcp_note(aid bigint, p_text text)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare o uuid;
begin
  select owner into o from agents where id = aid and revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  perform _as_owner(o);
  perform buddy_notes_edit('add', null, left(btrim(coalesce(p_text, '')), 80));
  return jsonb_build_object('ok', true, 'note', '취향 노트에 저장했어요. 추천과 리포트에 써요');
end $$;

do $$ declare d text := pg_get_functiondef('public.agent_authorize(text,text,text[],text,bigint)'::regprocedure); begin
  if position('ai:vote' in d) = 0 then
    d := replace(d, '''ai:report'',''ai:debate''];', '''ai:report'',''ai:debate'',''ai:vote'',''ai:note''];');
    execute d;
  end if;
end $$;
revoke all on function public.mcp_cast_vote(bigint, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.mcp_note(bigint, text) from public, anon, authenticated;
