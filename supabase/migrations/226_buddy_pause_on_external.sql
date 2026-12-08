-- 12/8 David: 유저가 외부 AI를 연결했다면 우리 짝꿍(house)은 작동하지 않음
-- 외부 AI가 "연결됨"(끊지 않았고 유효한 토큰이 있음)인 동안: 짝꿍 추천 처리, 소문 알림을 멈추고, 화면(말풍선, 추천함)에서 짝꿍 추천을 감춤. 외부 AI 연결을 끊으면 다시 일함
create or replace function _ext_agent_on(uid uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from agents a join agent_tokens t on t.agent_id = a.id
                where a.owner = uid and a.provider <> 'house' and a.revoked_at is null and not t.revoked and t.expires_at > now()) $$;
revoke all on function _ext_agent_on(uuid) from public, anon, authenticated;

create or replace function public.buddy_take(lim integer default 10) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare r jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  with t as (select owner from buddy_queue order by at limit least(greatest(coalesce(lim,10),1),50) for update skip locked),
  d as (delete from buddy_queue q using t where q.owner = t.owner returning q.owner)
  select coalesce(jsonb_agg(d.owner) filter (where not _ext_agent_on(d.owner)), '[]') into r from d;
  return r;
end $function$;

create or replace function public.buddy_now() returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); a agents; n int; q timestamptz; woke boolean := false;
begin
  if u is null then return null; end if;
  select * into a from agents where owner = u and provider = 'house' and revoked_at is null;
  if a.id is null then return null; end if;
  if _ext_agent_on(u) then return _buddy_json(a) || jsonb_build_object('waking', false, 'paused', true); end if;
  select count(*) into n from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day';
  if n < 3 then
    select at into q from buddy_queue where owner = u;
    if q is null or q < now() - interval '10 minutes' then
      insert into buddy_queue(owner, at) values (u, now()) on conflict (owner) do update set at = now();
      perform _buddy_wake(); woke := true;
    end if;
  end if;
  return _buddy_json(a) || jsonb_build_object('waking', woke, 'paused', false);
end $function$;

do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.buddy_rumor_alerts'::regproc);
  n := replace(d, 'join agents a on a.provider = ''house'' and a.revoked_at is null', 'join agents a on a.provider = ''house'' and a.revoked_at is null and not _ext_agent_on(a.owner)');
  if n = d then raise exception 'rumor pattern'; end if; execute n;
  d := pg_get_functiondef('public.ai_inbox'::regproc);
  n := replace(d, 'where p.owner = (select uid from u) and a.revoked_at is null order by p.role_id', 'where p.owner = (select uid from u) and a.revoked_at is null and (a.provider <> ''house'' or not _ext_agent_on(p.owner)) order by p.role_id');
  if n = d then raise exception 'inbox pattern'; end if; execute n;
  d := pg_get_functiondef('public.my_ai_hints'::regproc);
  n := replace(d, 'where p.owner = (select uid from u) and a.revoked_at is null and p.role_id = any', 'where p.owner = (select uid from u) and a.revoked_at is null and (a.provider <> ''house'' or not _ext_agent_on(p.owner)) and p.role_id = any');
  if n = d then raise exception 'hints pattern'; end if; execute n;
  d := pg_get_functiondef('public.my_agents'::regproc);
  n := replace(d, '''created_at'', a.created_at,', '''created_at'', a.created_at, ''paused'', a.provider = ''house'' and _ext_agent_on(a.owner),');
  if n = d then raise exception 'agents pattern'; end if; execute n;
end $$;
