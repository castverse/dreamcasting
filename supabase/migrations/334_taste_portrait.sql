-- 12/15 David: "지금까지 내 대화를 보고 네가 보는 내 배우, 배역, 작품 취향을 말해 줘" 같은 주관식 답을 AI 앱에서 그대로 받아 씀
-- AI가 쓴 "내가 본 너의 취향" 글(40~800자)을 확인 대기로 받고, 주인이 나 탭에서 "맞아요"를 눌러야 저장. 데이터 해자: 주인 본인에게만 보임
-- 스위치는 taste_mcp(332). 개인 정보처럼 보이는 글(이메일, 전화번호, 주소창 주소)은 받지 않음
create table if not exists public.taste_portrait (
  user_id uuid primary key references auth.users(id) on delete cascade, pending text, pending_agent bigint, pending_at timestamptz,
  saved text, saved_agent bigint, saved_at timestamptz);
alter table public.taste_portrait enable row level security;
revoke all on table public.taste_portrait from anon, authenticated;

create or replace function public.mcp_taste_portrait(aid bigint, p_text text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); t text := btrim(coalesce(p_text, ''));
begin
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  if not (_taste_on('taste_mcp', o) or _taste_on('taste_import', o)) then raise exception '아직 준비 중인 기능이에요'; end if;
  if char_length(t) < 40 then raise exception '취향 이야기가 너무 짧아요(40자 이상)'; end if;
  if char_length(t) > 800 then raise exception '800자 안으로 줄여 주세요'; end if;
  if t ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' or t ~ '\d{2,4}[- .]?\d{3,4}[- .]?\d{4}' or t ~* 'https?://' then
    raise exception '이메일, 전화번호, 주소 같은 개인 정보나 링크는 빼고 드라마, 영화 취향만 써 주세요';
  end if;
  perform _taste_tick(o, 'mcp', 10);
  insert into taste_portrait(user_id, pending, pending_agent, pending_at) values (o, t, aid, now())
  on conflict (user_id) do update set pending = excluded.pending, pending_agent = aid, pending_at = now();
  perform agent_log(aid, 'taste_portrait', 'taste', jsonb_build_object('len', char_length(t)));
  return jsonb_build_object('ok', true, 'status', 'pending', 'url', 'https://castverse.app/#me',
    'note', '받았어요. 주인이 캐스트버스 나 탭 "AI 취향 가져오기"에서 "맞아요"를 누르면 저장돼요. 이 글에 나온 배우와 작품은 submit_taste_card로도 보내 주세요');
end $$;

create or replace function public.my_taste_portrait() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select jsonb_build_object('pending', p.pending, 'pending_at', p.pending_at,
      'pending_agent', (select name from agents where id = p.pending_agent), 'saved', p.saved, 'saved_at', p.saved_at,
      'saved_agent', (select name from agents where id = p.saved_agent))
    from taste_portrait p where p.user_id = auth.uid()), '{}'::jsonb)
$$;

create or replace function public.taste_portrait_decide(p_ok boolean) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_ok then
    update taste_portrait set saved = pending, saved_agent = pending_agent, saved_at = now(), pending = null, pending_agent = null, pending_at = null
     where user_id = u and pending is not null;
    insert into user_taste(user_id, dirty_at) values (u, clock_timestamp()) on conflict (user_id) do update set dirty_at = clock_timestamp();
  else
    update taste_portrait set pending = null, pending_agent = null, pending_at = null where user_id = u;
  end if;
  return my_taste_portrait();
end $$;

create or replace function public.taste_portrait_clear() returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  update taste_portrait set saved = null, saved_agent = null, saved_at = null where user_id = me();
  return my_taste_portrait();
end $$;

revoke all on function public.mcp_taste_portrait(bigint, text) from public, anon, authenticated;
revoke all on function public.my_taste_portrait(), public.taste_portrait_decide(boolean), public.taste_portrait_clear() from public, anon;
grant execute on function public.my_taste_portrait(), public.taste_portrait_decide(boolean), public.taste_portrait_clear() to authenticated;
