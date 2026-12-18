-- 357 게스트 기록 저장(12/17 David): 저장 방법 네 가지(구글, 카카오, 내 AI, 저장 코드)와 AI 회원 표 가중치 바로잡기
-- 1) AI 회원 표 가중치(242)를 계정 종류가 아니라 "AI가 MCP로 낸 표"(votes.by_agent)에만 매김. 사람이 앱에서 직접 고른 표는 사람 표
-- 2) 저장 코드 게스트: 이메일 없는 계정(member_kind saved, test_tag 없음) + 저장 코드 CAST-XXXX-XXXX(해시만 보관)
-- 3) 되찾기: device_code_take가 저장 코드 또는 AI에게 받은 6자리 코드(10분, 한 번)로 주인을 찾아 줌(Edge Function devopen이 부름, IP당 하루 10번)

-- 1) 표 가중치
alter table public.votes add column if not exists by_agent boolean not null default false;
create or replace function public.votes_agent_w() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(current_setting('dc.src', true), '') = 'agent' and is_agent_member(new.user_id) then new.by_agent := true; new.weight := 0;
  elsif tg_op = 'INSERT' or new.by_agent then new.by_agent := false; new.weight := 1; end if;
  return new;
end $$;
drop trigger if exists votes_agent_w on public.votes;
create trigger votes_agent_w before insert or update of candidate_id on public.votes for each row execute function votes_agent_w();
create or replace function public._ai_rebalance(cid bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare kk int := greatest(1, coalesce((select (c.v->>'n')::int from app_config c where c.k = 'ai_vote_per_human'), 3));
begin
  update votes v set weight = x.w
  from (select v2.user_id, v2.role_id, case when row_number() over (order by v2.created_at, v2.user_id) % kk = 0 then 1 else 0 end w
        from votes v2 where v2.candidate_id = cid and v2.by_agent) x
  where v.user_id = x.user_id and v.role_id = x.role_id and v.weight is distinct from x.w;
end $$;
create or replace function public.votes_agent_rb() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op in ('INSERT','UPDATE') and new.by_agent then perform _ai_rebalance(new.candidate_id); end if;
  if tg_op in ('DELETE','UPDATE') and old.by_agent and (tg_op = 'DELETE' or old.candidate_id is distinct from new.candidate_id) then perform _ai_rebalance(old.candidate_id); end if;
  return null;
end $$;
do $do$
declare s text;
begin
  s := pg_get_viewdef('mart.votes_human'::regclass);
  if position('is_agent_member(user_id)' in s) = 0 then raise exception 'votes_human 정의가 예상과 달라요'; end if;
  execute 'create or replace view mart.votes_human as ' || replace(s, 'is_agent_member(user_id)', 'by_agent');
  s := pg_get_viewdef('mart.votes_assisted'::regclass);
  if position('is_agent_member(user_id)' in s) = 0 then raise exception 'votes_assisted 정의가 예상과 달라요'; end if;
  execute 'create or replace view mart.votes_assisted as ' || replace(s, 'is_agent_member(user_id)', 'by_agent');
  s := pg_get_viewdef('mart.agent_assisted_pref'::regclass);
  if position('is_agent_member(v.user_id)' in s) = 0 then raise exception 'agent_assisted_pref 정의가 예상과 달라요'; end if;
  execute 'create or replace view mart.agent_assisted_pref as ' || replace(s, 'is_agent_member(v.user_id)', 'v.by_agent');
  s := pg_get_viewdef('mart.ai_member_pref'::regclass);
  if position($q$(p.member_kind = 'agent'::text)$q$ in s) = 0 then raise exception 'ai_member_pref 정의가 예상과 달라요'; end if;
  execute 'create or replace view mart.ai_member_pref as ' || replace(s, $q$(p.member_kind = 'agent'::text)$q$, 'v.by_agent');
end $do$;

-- 2) 저장 코드 게스트
alter table public.profiles drop constraint if exists profiles_member_kind_chk;
alter table public.profiles add constraint profiles_member_kind_chk check (member_kind = any (array['human','agent','saved']));
create or replace function public.tag_test_profile() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.test_tag is null and exists (select 1 from auth.users u where u.id = new.id and u.email like '%.test') then new.test_tag := 'qa';
  elsif new.test_tag is null and coalesce(new.member_kind,'human') not in ('agent','saved') and exists (select 1 from auth.users u where u.id = new.id and u.is_anonymous) then new.test_tag := 'anon'; end if;
  return new;
end $$;
create table if not exists public.guest_save(
  user_id uuid primary key references auth.users(id) on delete cascade,
  code_hash text not null unique,
  created_at timestamptz not null default now(),
  issued_at timestamptz not null default now(),
  used_at timestamptz);
alter table public.guest_save enable row level security;

create or replace function public.save_member_start(p_ver text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); cur profiles; nick text; i int := 0;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not coalesce((select is_anonymous from auth.users where id = u), false) then raise exception '이미 계정이 있어요'; end if;
  select * into cur from profiles where id = u;
  if cur.id is not null then return jsonb_build_object('nickname', cur.nickname, 'new', false, 'kind', cur.member_kind); end if;
  loop
    i := i + 1;
    nick := '캐스팅 게스트 ' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists(select 1 from profiles where nickname = nick);
    if i > 20 then nick := '캐스팅 게스트 ' || substr(replace(u::text, '-', ''), 1, 6); exit; end if;
  end loop;
  insert into profiles(id, nickname, member_kind, private) values (u, nick, 'saved', true);
  perform set_consent(true, false, false, p_ver);
  insert into events(kind, user_id, meta) values ('save_member_start', u, '{}'::jsonb);
  return jsonb_build_object('nickname', nick, 'new', true, 'kind', 'saved');
end $$;
grant execute on function public.save_member_start(text) to authenticated;

create or replace function public._save_norm(c text) returns text language sql immutable as $$
  select upper(regexp_replace(coalesce(c,''), '[^0-9A-Za-z]', '', 'g')) $$;

create or replace function public.save_code_issue() returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare u uuid := auth.uid(); al text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; body text; code text; i int; n int;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if exists(select 1 from auth.identities i where i.user_id = u and i.provider in ('google','kakao')) then raise exception '구글이나 카카오 계정은 저장 코드가 필요 없어요'; end if;
  if not coalesce((select is_anonymous from auth.users where id = u), false) and not exists(select 1 from profiles where id = u and member_kind = 'saved') then raise exception '저장 코드는 게스트 기록에만 만들 수 있어요'; end if;
  if not exists(select 1 from profiles where id = u) then raise exception '먼저 저장을 시작해 주세요'; end if;
  select count(*) into n from events where user_id = u and kind = 'save_code_issue' and at > now() - interval '1 day';
  if n >= 5 then raise exception '오늘은 저장 코드를 더 만들 수 없어요. 내일 다시 해 주세요'; end if;
  loop
    body := '';
    for i in 1..8 loop body := body || substr(al, 1 + (get_byte(gen_random_bytes(1), 0) % 32), 1); end loop;
    exit when not exists(select 1 from guest_save where code_hash = encode(digest('CAST' || body, 'sha256'), 'hex'));
  end loop;
  code := 'CAST-' || substr(body, 1, 4) || '-' || substr(body, 5, 4);
  insert into guest_save(user_id, code_hash) values (u, encode(digest('CAST' || body, 'sha256'), 'hex'))
  on conflict (user_id) do update set code_hash = excluded.code_hash, issued_at = now();
  insert into events(kind, user_id, meta) values ('save_code_issue', u, '{}'::jsonb);
  return jsonb_build_object('code', code, 'url', 'https://castverse.app/#save/' || code);
end $$;
grant execute on function public.save_code_issue() to authenticated;

create or replace function public.my_save_state() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('anon', coalesce((select is_anonymous from auth.users where id = auth.uid()), false) or exists(select 1 from profiles where id = auth.uid() and member_kind = 'saved'),
    'kind', (select member_kind from profiles where id = auth.uid()),
    'code', exists(select 1 from guest_save where user_id = auth.uid()),
    'issued_at', (select issued_at from guest_save where user_id = auth.uid())) $$;
grant execute on function public.my_save_state() to authenticated;

-- 3) 되찾기: 저장 코드(여러 번) 또는 AI 6자리(10분, 한 번)
alter table public.device_tickets add column if not exists code_hash text;
create index if not exists device_tickets_code on public.device_tickets(code_hash) where used_at is null;
create or replace function public.device_code_take(p_code text, p_sid text, p_ipk text) returns uuid language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare c text := _save_norm(p_code); o uuid; r device_tickets; cnt int;
begin
  insert into api_tick as a (k, fn, day, n) values ('ipk:' || left(coalesce(p_ipk,'none'), 40), 'devcode', (now() at time zone 'Asia/Seoul')::date, 1)
    on conflict on constraint api_tick_pkey do update set n = a.n + 1 returning a.n into cnt;
  if cnt > 10 then raise exception 'rate_limited'; end if;
  if c ~ '^CAST[2-9A-HJ-NP-Z]{8}$' then
    update guest_save set used_at = now() where code_hash = encode(digest(c, 'sha256'), 'hex') returning user_id into o;
    return o;
  elsif c ~ '^[0-9]{6}$' then
    update device_tickets set used_at = now(), used_sid = left(p_sid, 64)
     where code_hash = encode(digest('D' || c, 'sha256'), 'hex') and used_at is null and expires_at > now()
    returning * into r;
    return r.owner;
  end if;
  return null;
end $$;
revoke all on function public.device_code_take(text, text, text) from public, anon, authenticated;

-- AI의 다른 기기에서 열기: 링크와 함께 6자리 코드(홈 화면 앱과 다른 브라우저에서 넣을 수 있게)
do $do$
declare s text := pg_get_functiondef('public.mcp_device_link(bigint)'::regprocedure); s0 text;
begin
  s0 := s;
  s := replace(s, $a$declare o uuid; tok text; n int;$a$, $a$declare o uuid; tok text; n int; dg text;$a$);
  s := replace(s, $a$  tok := encode(gen_random_bytes(24), 'hex');
  insert into device_tickets(token_hash, owner, agent_id, expires_at) values (encode(digest(tok, 'sha256'), 'hex'), o, aid, now() + interval '10 minutes');$a$,
  $a$  tok := encode(gen_random_bytes(24), 'hex');
  loop
    dg := lpad(((get_byte(gen_random_bytes(1),0) * 65536 + get_byte(gen_random_bytes(1),0) * 256 + get_byte(gen_random_bytes(1),0)) % 1000000)::text, 6, '0');
    exit when not exists(select 1 from device_tickets where code_hash = encode(digest('D' || dg, 'sha256'), 'hex') and used_at is null and expires_at > now());
  end loop;
  insert into device_tickets(token_hash, owner, agent_id, expires_at, code_hash) values (encode(digest(tok, 'sha256'), 'hex'), o, aid, now() + interval '10 minutes', encode(digest('D' || dg, 'sha256'), 'hex'));$a$);
  s := replace(s, $a$return jsonb_build_object('url', 'https://castverse.app/#open/' || tok, 'expires_in_min', 10,
    'note', '이 링크는 10분 동안 한 번만 열려요. 주인에게만 보여 주고, 다른 곳에 남기지 마세요');$a$,
  $a$return jsonb_build_object('url', 'https://castverse.app/#open/' || tok, 'code', substr(dg,1,3) || ' ' || substr(dg,4,3), 'expires_in_min', 10,
    'note', '링크를 누르거나, 캐스트버스 나 탭이나 첫 화면의 "저장 코드로 이어 하기" 칸에 6자리 코드를 넣으면 같은 기록이 열려요. 홈 화면에 추가한 앱에서는 코드를 쓰세요. 둘 다 10분 동안 한 번만 쓰여요. 주인에게만 보여 주세요');$a$);
  if position('code_hash' in s) = 0 or position($a$'code', substr(dg$a$ in s) = 0 then raise exception 'mcp_device_link 정의가 예상과 달라요'; end if;
  execute s;
end $do$;
