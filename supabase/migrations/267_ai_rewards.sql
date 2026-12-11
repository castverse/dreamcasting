-- 12/10 David 승인 이슈 #54 2, 3번(남은 부분): AI 연동 단계별 보상과 MCP 심화 리포트
-- 원칙: 보상은 더 깊은 정보와 꾸미기만(리그 점수, 촉 포인트를 더 주지 않음). 숫자는 서버가 계산하고 AI는 해설만. AI 화면에는 배우 사진 없음
-- 스위치: app_config ai_rewards(꺼진 채 추가, 운영자는 _taste_on 규칙대로 늘 켜짐). 표와 열 변경 없음
-- 번호: 264 taste_switch_prep(#61), 265 share_pair_month(#59), 266 taste_events(#63)
-- 적용 전: select backup_table('app_config');

insert into public.app_config (k, v) values ('ai_rewards', '{"on": false}'::jsonb) on conflict (k) do nothing;

-- 1. 발견 리포트 본체(주인 uid 기준). mcp_taste_match와 사이트 보상 시트가 함께 씀. works는 결이 맞는 안 고른 배역을 판(작품)별로 묶음
create or replace function public._taste_match_o(o uuid, lim int default 5) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare c text; v_n int := least(greatest(coalesce(lim, 5), 1), 10);
begin
  c := _owner_code(o);
  if c is null then return jsonb_build_object('ok', false, 'note', '아직 취향 결을 계산할 표가 부족해요. 배역을 몇 개 더 고르면 맞춤 추천이 나와요', 'url', 'https://castverse.app/'); end if;
  return jsonb_build_object('ok', true, 'taste_type', c, 'taste_words', _rtype_words(c),
    'actors', (select coalesce(jsonb_agg(z.j), '[]') from (
       select jsonb_build_object('id', p.id, 'name', p.name, 'url', 'https://castverse.app/#a/' || p.name, 'same_type_roles', f.k, 'analyzed_roles', f.tot,
         'example_roles', (select coalesce(jsonb_agg(e.title || ' ' || coalesce((select w->>'ch' from jsonb_array_elements(coalesce(p.profile->'works', '[]')) w where w->>'title' = e.title and coalesce(w->>'ch', '') <> '' limit 1), e.ch, '')), '[]') from (select title, ch from film_type x where x.person_id = f.person_id and x.code = c order by year desc nulls last limit 2) e),
         'why', _rtype_words(c) || ' 인물을 ' || f.k || '번 연기') j
       from (select person_id, count(*) filter (where code = c) k, count(*) tot from film_type where code is not null group by person_id) f
       join people p on p.id = f.person_id
       where f.k >= 2 and f.k * 3 >= f.tot and not coalesce(p.blocked, false) and p.died is null
         and not exists(select 1 from fan_follows ff where ff.user_id = o and ff.person_id = p.id)
         and not exists(select 1 from votes v join candidates cd on cd.id = v.candidate_id where v.user_id = o and cd.person_id = p.id)
       order by f.k desc, f.k::real / f.tot desc, p.pop desc nulls last limit v_n) z),
    'roles', (select coalesce(jsonb_agg(z.j), '[]') from (
       select jsonb_build_object('role_id', r.id, 'work', t.title, 'role', r.ch, 'type', r.rtype, 'url', 'https://castverse.app/#' || t.id,
         'match', case when r.rtype = c then '같은 결' else '세 축이 같음' end) j
       from roles r join topics t on t.id = r.topic_id
       where r.rtype ~ '^[WC][LD][MP][GA]$' and r.stage in ('dream', 'rumor') and role_open(r.id)
         and (r.rtype = c or (substr(r.rtype,1,1) = substr(c,1,1))::int + (substr(r.rtype,2,1) = substr(c,2,1))::int + (substr(r.rtype,3,1) = substr(c,3,1))::int + (substr(r.rtype,4,1) = substr(c,4,1))::int = 3)
         and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = o)
       order by (r.rtype = c) desc, t.closes_at asc nulls last limit v_n) z),
    'works', (select coalesce(jsonb_agg(z.j order by z.same desc, z.n desc), '[]') from (
       select jsonb_build_object('topic', t.id, 'work', t.title, 'url', 'https://castverse.app/#' || t.id,
           'roles', jsonb_agg(r.ch order by (r.rtype = c) desc), 'why', '결이 맞는 배역 ' || count(*) || '개를 아직 안 골랐어요') j,
         count(*) filter (where r.rtype = c) same, count(*) n
       from roles r join topics t on t.id = r.topic_id
       where r.rtype ~ '^[WC][LD][MP][GA]$' and r.stage in ('dream', 'rumor') and role_open(r.id)
         and (r.rtype = c or (substr(r.rtype,1,1) = substr(c,1,1))::int + (substr(r.rtype,2,1) = substr(c,2,1))::int + (substr(r.rtype,3,1) = substr(c,3,1))::int + (substr(r.rtype,4,1) = substr(c,4,1))::int = 3)
         and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = o)
       group by t.id, t.title order by count(*) filter (where r.rtype = c) desc, count(*) desc limit least(v_n, 5)) z),
    'how', '배우와 배역마다 근거 한 줄로 소개하고, 판 주소를 함께 줘 주인이 직접 고르게 하세요. 배우 사진은 보내지 않아요',
    'source', '배역 결 분석 캐스트버스, 출연 기록 TMDB');
end $$;
revoke all on function public._taste_match_o(uuid, int) from public, anon, authenticated;

create or replace function public.mcp_taste_match(aid bigint, lim int default 5) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin return _taste_match_o(_mcp_owner(aid), lim); end $$;
revoke all on function public.mcp_taste_match(bigint, int) from public, anon, authenticated;

-- 2. 업적 이야기(시간순). 3단계 보상 "업적 확장판"과 MCP 리포트가 씀
create or replace function public._achv_o(o uuid) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(e order by (e->>'at')::timestamptz), '[]') from (
    select jsonb_build_object('at', min(created_at), 'k', 'first_vote', 'title', '첫 캐스팅', 'line', '처음으로 배역에 한 표를 냈어요') e from votes where user_id = o having count(*) > 0
    union all select jsonb_build_object('at', x.created_at, 'k', 'votes_' || x.rn, 'title', x.rn || '번째 캐스팅', 'line', x.rn || '개 배역을 골랐어요')
      from (select created_at, row_number() over (order by created_at) rn from votes where user_id = o) x where x.rn in (10, 50, 100, 300)
    union all select jsonb_build_object('at', min(created_at), 'k', 'first_fan', 'title', '첫 최애', 'line', '처음으로 배우의 팬이 됐어요') from fan_follows where user_id = o having count(*) > 0
    union all select jsonb_build_object('at', min(created_at), 'k', 'first_hit', 'title', '첫 적중', 'line', '내가 고른 배우가 결과와 맞았어요') from point_log where user_id = o and (reason like '캐스팅 적중%' or reason = 'round_hit') having count(*) > 0
    union all select jsonb_build_object('at', min(created_at), 'k', 'first_pm_win', 'title', '첫 촉 적중', 'line', '처음으로 촉을 맞혔어요') from pm_bet where user_id = o and result = 'win' having count(*) > 0
    union all select jsonb_build_object('at', at, 'k', 'taste_card', 'title', '취향 공개', 'line', '내 AI가 본 내 취향을 캐스트버스로 가져왔어요') from user_taste_src where user_id = o and src = 'ai_import' and status = 'ok' and data is not null
    union all select jsonb_build_object('at', min(created_at), 'k', 'ai_partner', 'title', 'AI 파트너', 'line', '평소 쓰는 AI를 캐스트버스에 연결했어요') from agents where owner = o and provider <> 'house' having count(*) > 0
    union all select jsonb_build_object('at', min(at), 'k', 'first_ai_ok', 'title', '첫 팀 플레이', 'line', 'AI 추천을 보고 처음으로 내가 골랐어요') from agent_decisions where owner = o and decision in ('accepted', 'edited') having count(*) > 0
  ) z $$;
revoke all on function public._achv_o(uuid) from public, anon, authenticated;

-- 3. 배지(꾸미기만): 취향 공개(1단계), AI 파트너(2단계), AI 단골(3단계)
create or replace function public._ai_badges(lv jsonb) returns jsonb language sql immutable as $$
  select jsonb_build_array(
    jsonb_build_object('k', 'taste_open', 'name', '취향 공개', 'got', coalesce((lv->>'taste_card')::boolean, false), 'how', '내 AI의 취향 카드 가져오기'),
    jsonb_build_object('k', 'ai_partner', 'name', 'AI 파트너', 'got', coalesce((lv->>'connector')::boolean, false), 'how', 'AI 앱에 캐스트버스 커넥터 연결'),
    jsonb_build_object('k', 'ai_regular', 'name', 'AI 단골', 'got', coalesce((lv->>'level')::int, 0) >= 3, 'how', '최근 4주 매주 내 AI로 캐스트버스 쓰기')) $$;

-- 4. 3단계: 새 판 하루 먼저 보기(목록만, 투표는 열린 뒤)
create or replace function public._early_topics() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'opens_at', t.opens_at, 'roles', (select count(*) from roles r where r.topic_id = t.id)) order by t.opens_at), '[]')
  from topics t
  where t.opens_at > now() and t.opens_at <= now() + interval '1 day'
    and coalesce(t.auto->>'status', '') not in ('excluded', 'rejected', 'pending') and t.auto->'hide' is null $$;
revoke all on function public._early_topics() from public, anon, authenticated;

-- 5. 사이트: 나 탭 보상 카드와 보상 시트
create or replace function public.my_ai_rewards() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); lv jsonb; adm boolean;
begin
  if u is null then return null; end if;
  if not _taste_on('ai_rewards', u) then return jsonb_build_object('on', false); end if;
  lv := _ai_level(u);
  -- 운영자는 QA를 위해 잠긴 칸도 미리 봄(preview true, 화면에 "운영자 미리 보기" 표시). 배지와 단계는 실제 값 그대로
  adm := coalesce((select is_admin from profiles where id = u), false);
  return jsonb_build_object('on', true, 'preview', adm, 'level', lv, 'badges', _ai_badges(lv),
    'dna', case when (lv->>'taste_card')::boolean or adm then _taste_match_o(u, 3) end,
    'achievements', case when (lv->>'level')::int >= 3 or adm then _achv_o(u) end,
    'early', case when (lv->>'level')::int >= 3 or adm then _early_topics() end);
end $$;
revoke all on function public.my_ai_rewards() from public, anon;
grant execute on function public.my_ai_rewards() to authenticated;

-- 6. MCP 심화 리포트 한 곳: dashboard(연결 보상 대시보드), taste_dna, discover, achievements. MCP Apps 카드 화면(ui://castverse/report.html)과 글 둘 다 이 결과를 씀
create or replace function public.mcp_report(aid bigint, p_kind text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); lv jsonb := _ai_level(o); k text := coalesce(nullif(p_kind, ''), 'dashboard'); out jsonb; adm boolean;
begin
  -- 사이트와 같은 스위치 뒤(운영자는 늘 열림). 업적 이야기는 사이트처럼 3단계 또는 운영자만(리뷰 지적)
  if not _taste_on('ai_rewards', o) then return jsonb_build_object('ok', false, 'kind', k, 'note', '아직 준비 중인 기능이에요. 캐스트버스 사이트에서 확인해 주세요', 'site', 'https://castverse.app/#me'); end if;
  adm := coalesce((select is_admin from profiles where id = o), false);
  out := jsonb_build_object('kind', k, 'owner', (select nickname from profiles where id = o), 'agent', (select name from agents where id = aid),
    'level', lv, 'badges', _ai_badges(lv), 'site', 'https://castverse.app/#me');
  if k = 'dashboard' then
    out := out || jsonb_build_object('score', agent_score(aid),
      'waiting_approval', (select count(distinct p.role_id) from agent_picks p join agents g on g.id = p.agent_id and g.revoked_at is null join roles r on r.id = p.role_id where p.owner = o and r.stage in ('dream','rumor') and role_open(r.id)
         and not exists(select 1 from votes v where v.role_id = p.role_id and v.user_id = o)
         and not exists(select 1 from agent_decisions d where d.owner = o and d.kind = 'pick' and d.ref_id = p.role_id)),
      'open_unpicked', (select count(*) from roles r where r.stage in ('dream','rumor') and role_open(r.id) and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = o)),
      'votes', (select count(*) from votes where user_id = o));
  elsif k = 'taste_dna' then
    out := out || jsonb_build_object('dna', mcp_taste_dna(aid));
  elsif k = 'discover' then
    out := out || jsonb_build_object('discover', _taste_match_o(o, 5));
  elsif k = 'achievements' then
    if coalesce((lv->>'level')::int, 0) < 3 and not adm then return out || jsonb_build_object('ok', false, 'note', '업적 이야기는 AI 연동 3단계(최근 4주 매주 함께)에서 열려요'); end if;
    out := out || jsonb_build_object('achievements', _achv_o(o),
      'share_text', (select string_agg(to_char((e->>'at')::timestamptz at time zone 'Asia/Seoul', 'YYYY.MM.DD') || ' ' || (e->>'title'), E'\n' order by (e->>'at')::timestamptz)
         from jsonb_array_elements(_achv_o(o)) e) || E'\n캐스트버스 castverse.app');
  else raise exception '없는 리포트예요: %', k;
  end if;
  return out || jsonb_build_object('how', '숫자는 캐스트버스가 계산했어요. 바꾸지 말고 해설만 하세요. 배우 사진은 보내지 않아요');
end $$;
revoke all on function public.mcp_report(bigint, text) from public, anon, authenticated;
