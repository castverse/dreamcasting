-- 12/8 David: 로그인보다 "AI 짝꿍과 시작하기"를 앞세움. 이메일 없는 익명 계정(Supabase signInAnonymously)으로 바로 시작하고, 나중에 구글로 이어 기록을 지킴
-- 익명 계정 프로필은 test_tag 'anon': 데이터 상품, AI 리그 등 is_test_user로 거르는 곳에서 자동 제외. 공개 득표 집계에는 표가 그대로 들어감
-- 초대제(invite_only)가 켜져 있으면 익명 시작도 닫힘. app_config anon_start {on:true}로 초대제와 따로 열 수 있음(기본 꺼짐)
insert into app_config(k, v) values ('anon_start', '{"on": false}'::jsonb) on conflict (k) do nothing;

-- 첫 화면이 익명 계정을 만들기 전에 묻는 함수(비로그인 호출 가능)
create or replace function public.anon_open() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select not invite_only() or coalesce((select (v->>'on')::boolean from app_config where k = 'anon_start'), false) $$;
grant execute on function public.anon_open() to anon, authenticated;

-- 익명 계정의 프로필(자동 닉네임 "캐스팅 손님 1234")과 약관 동의 기록
create or replace function public.anon_profile(p_ver text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); nick text; i int := 0;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not coalesce((select is_anonymous from auth.users where id = u), false) then raise exception '익명 계정만 쓸 수 있어요'; end if;
  select nickname into nick from profiles where id = u;
  if nick is not null then return jsonb_build_object('nickname', nick, 'new', false); end if;
  if not anon_open() and not exists(select 1 from invite_use where user_id = u) then raise exception 'anon_closed'; end if;
  loop
    i := i + 1;
    nick := '캐스팅 손님 ' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists(select 1 from profiles where nickname = nick);
    if i > 20 then nick := '캐스팅 손님 ' || substr(replace(u::text, '-', ''), 1, 6); exit; end if;
  end loop;
  insert into profiles(id, nickname, test_tag) values (u, nick, 'anon');
  perform set_consent(true, false, false, p_ver);
  return jsonb_build_object('nickname', nick, 'new', true);
end $$;
revoke all on function public.anon_profile(text) from public, anon;
grant execute on function public.anon_profile(text) to authenticated;

-- 구글로 이은 뒤: 익명 표시를 지움(그때부터 데이터 상품과 리그에 포함)
create or replace function public.anon_upgrade() returns boolean
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if coalesce((select is_anonymous from auth.users where id = u), true) then return false; end if;
  update profiles set test_tag = null where id = u and test_tag = 'anon';
  return found;
end $$;
revoke all on function public.anon_upgrade() from public, anon;
grant execute on function public.anon_upgrade() to authenticated;

-- purge_test_data: QA 계정만 지움(익명 계정은 실제 이용자라 지우지 않음). 서버 정의에서 조건만 바꿈
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.purge_test_data'::regproc);
  n := replace(d, 'exists (select 1 from profiles p where p.id = u.id and p.test_tag is not null)', 'exists (select 1 from profiles p where p.id = u.id and p.test_tag = ''qa'')');
  if n = d then raise exception 'purge_test_data 패턴을 찾지 못함'; end if;
  execute n;
end $$;
