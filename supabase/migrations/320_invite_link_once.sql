-- 12/14 David: 초대 링크는 한 번 쓰면 폐기, 초대 코드는 구글/카카오 정회원만, 첫 화면 대기 명단
-- 1) 입구 통과 때 코드를 기기(방문 번호)에 묶음. max_uses만큼의 기기만 통과, 같은 기기는 다시 통과
create table if not exists public.invite_gate_use (
  code text not null references public.invite_code(code) on delete cascade,
  sid text not null,
  at timestamptz not null default now(),
  primary key (code, sid)
);
alter table public.invite_gate_use enable row level security;

create or replace function public.invite_gate(c text, sid text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare ic invite_code; n int; s text := left(coalesce(sid, ''), 64);
begin
  if length(s) < 6 then return jsonb_build_object('ok', false, 'why', 'sid'); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  if exists(select 1 from invite_gate_use g where g.code = ic.code and g.sid = s) then
    return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스'), 'again', true);
  end if;
  if ic.expires_at is not null and ic.expires_at <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  select count(*) into n from invite_gate_use g where g.code = ic.code;
  if greatest(n, ic.uses) >= ic.max_uses then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  insert into invite_gate_use(code, sid) values (ic.code, s);
  return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스'));
end $$;
revoke all on function public.invite_gate(text, text) from public;
grant execute on function public.invite_gate(text, text) to anon, authenticated;

-- 확인만 하는 invite_check도 다른 기기가 이미 쓴 코드는 쓸 수 없음으로
create or replace function public.invite_check(c text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select jsonb_build_object('ok', greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) < ic.max_uses
      and (ic.expires_at is null or ic.expires_at > now()),
      'by', coalesce(p.nickname, '캐스트버스'))
    from invite_code ic left join profiles p on p.id = ic.owner where ic.code = upper(trim(c))), jsonb_build_object('ok', false))
$$;

-- 가입: 입구에서 이 코드를 쓴 기기라면 그 자리를 이어받음. 다른 기기들이 자리를 다 쓴 코드는 거절
drop function if exists public.invite_redeem(text);
create or replace function public.invite_redeem(c text, sid text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
#variable_conflict use_variable
declare u uuid := auth.uid(); ic invite_code; n int; mine boolean;
begin
  if u is null then raise exception '먼저 로그인해 주세요'; end if;
  if exists(select 1 from invite_use where user_id = u) then return jsonb_build_object('ok', true, 'already', true); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then raise exception '없는 초대 코드예요. 코드를 다시 확인해 주세요'; end if;
  if ic.expires_at is not null and ic.expires_at <= now() then raise exception '기간이 지난 초대 코드예요'; end if;
  if ic.owner = u then raise exception '내 초대 코드는 쓸 수 없어요'; end if;
  mine := sid is not null and exists(select 1 from invite_gate_use g where g.code = ic.code and g.sid = left(sid, 64));
  select count(*) into n from invite_gate_use g where g.code = ic.code;
  if ic.uses >= ic.max_uses or (not mine and n >= ic.max_uses) then raise exception '이미 사용된 초대 코드예요'; end if;
  insert into invite_use(user_id, code, inviter) values (u, ic.code, ic.owner);
  update invite_code set uses = uses + 1 where code = ic.code;
  insert into events(kind, user_id, meta) values ('invite_redeem', u, jsonb_build_object('code', ic.code, 'inviter', ic.owner));
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.invite_redeem(text, text) to authenticated;

-- 2) 초대 코드는 구글/카카오가 붙은 정회원만
create or replace function public.invite_member_ok(u uuid) returns boolean
language sql stable security definer set search_path to 'public', 'auth' as $$
  select exists(select 1 from auth.users x where x.id = u and not coalesce(x.is_anonymous, false))
     and exists(select 1 from auth.identities i where i.user_id = u and i.provider in ('google', 'kakao'))
$$;
revoke all on function public.invite_member_ok(uuid) from public, anon, authenticated;

create or replace function public.my_invites() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); k int := coalesce((select (v->>'per_user')::int from app_config where app_config.k = 'invite_only'), 5);
begin
  if not invite_member_ok(u) then return jsonb_build_object('eligible', false, 'codes', '[]'::jsonb, 'friends', '[]'::jsonb); end if;
  if exists (select 1 from invite_use iu join invite_code ic on ic.code = iu.code where iu.user_id = u and ic.note = 'F&F') then k := 10; end if;
  if not exists(select 1 from invite_code where owner = u) then
    insert into invite_code(code, owner, note) select invite_new_code(), u, '회원 기본' from generate_series(1, k);
  end if;
  return jsonb_build_object('eligible', true,
    'codes', (select jsonb_agg(jsonb_build_object('code', ic.code,
        'used', greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) >= ic.max_uses)
      order by greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) >= ic.max_uses, ic.created_at)
      from invite_code ic where ic.owner = u),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('nick', coalesce(p.nickname, '가입 진행 중'), 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id where iu.inviter = u), '[]'::jsonb));
end $$;

-- 3) 첫 화면 대기 명단(초대 코드가 없는 사람). 이메일과 동의만, 출시 알림 뒤 파기
create table if not exists public.waitlist (
  id bigserial primary key,
  email text not null,
  sid text,
  src text,
  consent_at timestamptz not null default now(),
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists waitlist_email_key on public.waitlist (email); -- 이메일은 소문자로만 저장
alter table public.waitlist add constraint waitlist_email_key unique using index waitlist_email_key;
alter table public.waitlist enable row level security;

create or replace function public.waitlist_join(email text, sid text default null, src text default null, agree boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
#variable_conflict use_variable
declare e text := lower(trim(coalesce(email, '')));
begin
  if not agree then return jsonb_build_object('ok', false, 'why', 'agree'); end if;
  if length(e) > 200 or e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return jsonb_build_object('ok', false, 'why', 'email'); end if;
  if sid is not null and (select count(*) from waitlist w where w.sid = left(sid, 64) and w.created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('ok', false, 'why', 'limit');
  end if;
  insert into waitlist(email, sid, src) values (e, left(sid, 64), left(src, 40)) on conflict on constraint waitlist_email_key do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.waitlist_join(text, text, text, boolean) from public;
grant execute on function public.waitlist_join(text, text, text, boolean) to anon, authenticated;

create or replace function public.admin_waitlist() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return jsonb_build_object('n', (select count(*) from waitlist),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('email', email, 'src', src, 'at', created_at, 'notified', notified_at) order by created_at desc) from waitlist), '[]'::jsonb));
end $$;
grant execute on function public.admin_waitlist() to authenticated;
