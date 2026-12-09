-- 241 (12/9 David): AI 회원. 유저가 자기 AI 앱에서 캐스트버스를 연결할 때 구글 로그인 없이 "AI 에이전트 등록하고 시작"
-- 익명 로그인(캡차) + 초대 코드 + 이 함수로 프로필을 만들고, 그 토큰은 유저 AI만 가짐
-- AI 회원은 유저의 대리인: 표, 취향, 선택을 사람 회원처럼 저장(test_tag 없음, 데이터에 남음). 비공개 참여가 기본(다른 유저에게 프로필과 기록이 보이지 않음)
alter table profiles add column if not exists member_kind text not null default 'human';
alter table profiles add column if not exists private boolean not null default false;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_member_kind_chk') then
    alter table profiles add constraint profiles_member_kind_chk check (member_kind in ('human','agent'));
  end if;
end $$;

create or replace function public.tag_test_profile()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if new.test_tag is null and exists (select 1 from auth.users u where u.id = new.id and u.email like '%.test') then new.test_tag := 'qa';
  elsif new.test_tag is null and coalesce(new.member_kind,'human') <> 'agent' and exists (select 1 from auth.users u where u.id = new.id and u.is_anonymous) then new.test_tag := 'anon'; end if;
  return new;
end $function$;

create or replace function public.agent_member_start(p_code text, p_nick text, p_ver text)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare u uuid := auth.uid(); nick text := nullif(trim(coalesce(p_nick,'')), ''); i int := 0; cur profiles;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not coalesce((select is_anonymous from auth.users where id = u), false) then raise exception '이미 계정이 있어요. 구글로 로그인해 연결해 주세요'; end if;
  select * into cur from profiles where id = u;
  if cur.id is not null then return jsonb_build_object('nickname', cur.nickname, 'new', false, 'kind', cur.member_kind); end if;
  if invite_only() then perform invite_redeem(p_code); end if;
  if nick is not null then
    nick := left(nick, 16);
    if exists(select 1 from profiles where nickname = nick) then raise exception '이미 쓰는 이름이에요. 다른 이름을 넣어 주세요'; end if;
  else
    loop
      i := i + 1;
      nick := 'AI 회원 ' || lpad((floor(random() * 10000))::int::text, 4, '0');
      exit when not exists(select 1 from profiles where nickname = nick);
      if i > 20 then nick := 'AI 회원 ' || substr(replace(u::text, '-', ''), 1, 6); exit; end if;
    end loop;
  end if;
  insert into profiles(id, nickname, member_kind, private) values (u, nick, 'agent', true);
  perform set_consent(true, false, false, p_ver);
  insert into events(kind, user_id, meta) values ('agent_member_start', u, '{}'::jsonb);
  return jsonb_build_object('nickname', nick, 'new', true, 'kind', 'agent');
end $function$;
grant execute on function public.agent_member_start(text, text, text) to authenticated;

-- 비공개 회원의 페이지는 본인 말고는 이름과 얼굴만
do $$ declare d text := pg_get_functiondef('public.user_page'::regproc); begin
  if position('''private'', true' in d) = 0 then
    d := replace(d, 'me_ := (u = auth.uid());', 'me_ := (u = auth.uid());
  if not me_ and coalesce((select private from profiles where id = u), false) then
    return jsonb_build_object(''me'', false, ''private'', true, ''profile'', (select jsonb_build_object(''nickname'', p.nickname, ''avatar'', p.avatar, ''agent'', p.member_kind = ''agent'') from profiles p where p.id = u));
  end if;');
    execute d;
  end if;
end $$;
