-- 317 다른 기기에서 열기(12/13 David): 게스트 + AI 연결(구글, 카카오가 없는 계정)은 AI 앱이 열쇠.
-- MCP 도구 open_on_device가 mcp_device_link(aid)로 10분, 한 번만 쓰는 링크를 받고, castverse.app/#open/<토큰>에서 Edge Function devopen이 device_ticket_take로 주인을 확인해 같은 계정으로 로그인시킴.
-- 구글이나 카카오가 붙은 계정은 그 로그인으로 들어오면 되므로 링크를 만들지 않음(로그인 링크가 AI 회사를 거치는 일을 줄임). 스위치 app_config device_open
create table if not exists public.device_tickets(
  id bigserial primary key,
  token_hash text not null unique,
  owner uuid not null references auth.users(id) on delete cascade,
  agent_id bigint,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_sid text);
alter table public.device_tickets enable row level security;
insert into app_config(k, v) values ('device_open', '{"on": false}') on conflict (k) do nothing;

create or replace function public.mcp_device_link(aid bigint)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare o uuid; tok text; n int;
begin
  if coalesce((select (v->>'on')::boolean from app_config where k = 'device_open'), false) is not true then
    return jsonb_build_object('error', '지금은 다른 기기에서 열기를 쓸 수 없어요');
  end if;
  select owner into o from agents where id = aid and revoked_at is null and provider <> 'house';
  if o is null then return jsonb_build_object('error', '연결된 AI를 찾지 못했어요'); end if;
  if exists (select 1 from auth.identities i where i.user_id = o and i.provider in ('google', 'kakao')) then
    return jsonb_build_object('error', '구글이나 카카오 계정이 있는 주인이에요. 그 계정으로 castverse.app에 로그인하면 같은 기록이 열려요', 'login', 'https://castverse.app/');
  end if;
  select count(*) into n from device_tickets where owner = o and created_at > now() - interval '1 day';
  if n >= 5 then return jsonb_build_object('error', '오늘은 링크를 더 만들 수 없어요. 내일 다시 해 주세요'); end if;
  tok := encode(gen_random_bytes(24), 'hex');
  insert into device_tickets(token_hash, owner, agent_id, expires_at) values (encode(digest(tok, 'sha256'), 'hex'), o, aid, now() + interval '10 minutes');
  return jsonb_build_object('url', 'https://castverse.app/#open/' || tok, 'expires_in_min', 10,
    'note', '이 링크는 10분 동안 한 번만 열려요. 주인에게만 보여 주고, 다른 곳에 남기지 마세요');
end $$;
revoke all on function public.mcp_device_link(bigint) from public, anon, authenticated;

create or replace function public.device_ticket_take(tok text, p_sid text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare r device_tickets;
begin
  update device_tickets set used_at = now(), used_sid = left(p_sid, 64)
   where token_hash = encode(digest(tok, 'sha256'), 'hex') and used_at is null and expires_at > now()
  returning * into r;
  return r.owner;
end $$;
revoke all on function public.device_ticket_take(text, text) from public, anon, authenticated;
