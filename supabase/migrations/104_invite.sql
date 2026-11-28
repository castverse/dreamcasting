-- 104 초대제 가입
-- 로그인(구글)은 누구나 되지만, 광장 계정(profiles)을 새로 만들려면 초대 코드를 먼저 리딤해야 함(app_config invite_only.on)
-- 이미 계정이 있는 사람은 그대로. 운영자(is_admin)는 예외
-- invite_code: 코드와 주인(추천인), 사용 횟수. invite_use: 피추천인 1명당 1행(누가 누구를 초대했는지 기록)
-- 회원은 가입하면 초대 코드 5개를 받음(각 1회용). 운영자는 여러 번 쓸 수 있는 코드를 만들 수 있음
insert into app_config(k, v) values ('invite_only', '{"on": true, "per_user": 5}') on conflict (k) do nothing;

create table if not exists invite_code (
  code text primary key,
  owner uuid references auth.users(id) on delete set null,
  max_uses int not null default 1,
  uses int not null default 0,
  note text not null default '',
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists invite_code_owner on invite_code(owner);
create table if not exists invite_use (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null references invite_code(code),
  inviter uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz not null default now()
);
create index if not exists invite_use_inviter on invite_use(inviter);
alter table invite_code enable row level security;
alter table invite_use enable row level security;

-- 헷갈리는 글자(0, O, 1, I, L) 없는 8자리
create or replace function public.invite_new_code() returns text language plpgsql volatile set search_path to 'public' as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text;
begin
  loop
    c := ''; for i in 1..8 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists(select 1 from invite_code where code = c);
  end loop;
  return c;
end $$;
revoke execute on function public.invite_new_code() from public, anon, authenticated;

create or replace function public.invite_only() returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (v->>'on')::boolean from app_config where k = 'invite_only'), false)
$$;

-- 코드 확인(로그인 전에도). 초대한 사람 닉네임을 보여 줌
create or replace function public.invite_check(c text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select jsonb_build_object('ok', ic.uses < ic.max_uses and (ic.expires_at is null or ic.expires_at > now()),
      'by', coalesce(p.nickname, '드림캐스팅 광장'))
    from invite_code ic left join profiles p on p.id = ic.owner where ic.code = upper(trim(c))), jsonb_build_object('ok', false))
$$;
grant execute on function public.invite_check(text) to anon, authenticated;

-- 내 상태: 초대제 여부, 리딤 여부, 계정 유무
create or replace function public.invite_status() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('only', invite_only(), 'redeemed', exists(select 1 from invite_use where user_id = auth.uid()),
    'profile', exists(select 1 from profiles where id = auth.uid()))
$$;
grant execute on function public.invite_status() to anon, authenticated;

create or replace function public.invite_redeem(c text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); ic invite_code;
begin
  if u is null then raise exception '먼저 로그인해 주세요'; end if;
  if exists(select 1 from invite_use where user_id = u) then return jsonb_build_object('ok', true, 'already', true); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then raise exception '없는 초대 코드예요. 코드를 다시 확인해 주세요'; end if;
  if ic.expires_at is not null and ic.expires_at <= now() then raise exception '기간이 지난 초대 코드예요'; end if;
  if ic.uses >= ic.max_uses then raise exception '이미 사용된 초대 코드예요'; end if;
  if ic.owner = u then raise exception '내 초대 코드는 쓸 수 없어요'; end if;
  insert into invite_use(user_id, code, inviter) values (u, ic.code, ic.owner);
  update invite_code set uses = uses + 1 where code = ic.code;
  insert into events(kind, user_id, meta) values ('invite_redeem', u, jsonb_build_object('code', ic.code, 'inviter', ic.owner));
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.invite_redeem(text) to authenticated;

-- 내 초대 코드(없으면 만들어 줌)와 초대한 친구
create or replace function public.my_invites() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); k int := coalesce((select (v->>'per_user')::int from app_config where app_config.k = 'invite_only'), 5);
begin
  if not exists(select 1 from invite_code where owner = u) then
    insert into invite_code(code, owner, note) select invite_new_code(), u, '회원 기본' from generate_series(1, k);
  end if;
  return jsonb_build_object(
    'codes', (select jsonb_agg(jsonb_build_object('code', ic.code, 'used', ic.uses >= ic.max_uses) order by ic.uses >= ic.max_uses, ic.created_at) from invite_code ic where ic.owner = u),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('nick', coalesce(p.nickname, '가입 진행 중'), 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id where iu.inviter = u), '[]'::jsonb));
end $$;
grant execute on function public.my_invites() to authenticated;

-- 운영: 코드 만들기(여러 번 쓰는 코드 가능)와 추천 관계 보기
create or replace function public.invite_make(n int, uses int default 1, memo text default '', days int default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r jsonb;
begin
  perform op_check();
  with ins as (insert into invite_code(code, owner, max_uses, note, expires_at)
    select invite_new_code(), null, greatest(1, invite_make.uses), coalesce(memo, ''), case when days is null then null else now() + make_interval(days => days) end
    from generate_series(1, least(greatest(n, 1), 200)) returning code)
  select jsonb_agg(code) into r from ins;
  return r;
end $$;
create or replace function public.invite_admin() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform op_check();
  return jsonb_build_object(
    'only', invite_only(),
    'ops', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'uses', uses, 'max', max_uses, 'note', note, 'exp', expires_at) order by created_at desc) from invite_code where owner is null), '[]'::jsonb),
    'tree', coalesce((select jsonb_agg(jsonb_build_object('who', coalesce(p.nickname, '(계정 만들기 전)'), 'by', coalesce(q.nickname, '운영 코드'), 'code', iu.code, 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id left join profiles q on q.id = iu.inviter), '[]'::jsonb));
end $$;
create or replace function public.invite_set(on_ boolean) returns void language plpgsql security definer set search_path to 'public' as $$
begin perform op_check(); update app_config set v = v || jsonb_build_object('on', on_) where k = 'invite_only'; end $$;
revoke execute on function public.invite_make(int,int,text,int) from anon;
revoke execute on function public.invite_admin() from anon;
revoke execute on function public.invite_set(boolean) from anon;

-- 계정 만들기(닉네임 첫 설정)는 초대 코드를 리딤한 사람만
do $$ declare d text; n text;
begin
  d := pg_get_functiondef('public.set_nickname'::regproc);
  n := replace(d, $q$  if exists(select 1 from profiles where nickname = n and id <> u) then$q$,
$q$  if invite_only() and not exists(select 1 from profiles where id = u) and not exists(select 1 from invite_use where user_id = u) then
    raise exception '초대 코드가 필요해요. 친구에게 받은 초대 코드를 먼저 입력해 주세요';
  end if;
  if exists(select 1 from profiles where nickname = n and id <> u) then$q$);
  if n = d then raise exception 'set_nickname 패턴 없음'; end if;
  execute n;
end $$;
