-- 12/11 David 결정 보강(해자 v2). 공유해도 되는 것과 절대 안 되는 것을 나눔
--   공유 가능: 내 성과와 프로필(나 탭), 촉 결과와 실시간 확률 추이, 리그 전체 리더보드, 지금 열린 판 안내
--   절대 불가: 유저 성향별 선호 배우, 최근 트렌딩 배우와 배역(화력, 화제성 순위와 흐름), 배우-작품-CF 상관관계 등
--              미디어 관계자, 광고주, 데이터 수집 업체가 돈을 내고 살 만한 데이터
--   공유 가능한 것도 경쟁 서비스나 크롤러가 통째로 가져가지 못하게 에이전트별(주인 기준) 하루 호출 상한
-- 1) 하루 호출 상한(주인 기준, 주인의 모든 AI 합산). 초과하면 오류 문구로 알림
create index if not exists agent_acts_owner_tool_at on public.agent_acts (owner, tool, created_at desc);
create or replace function public._mcp_quota(aid bigint, p_tool text, p_lim int) returns void
language plpgsql stable security definer set search_path to 'public' as $$
declare o uuid := (select owner from agents where id = aid); n int;
begin
  if o is null then return; end if;
  select count(*) into n from agent_acts where owner = o and tool = p_tool and created_at > now() - interval '24 hours';
  if n >= p_lim then raise exception '오늘은 % 조회를 더 할 수 없어요(하루 %회). 캐스트버스 사이트에서 직접 확인해 주세요', p_tool, p_lim; end if;
end $$;
revoke all on function public._mcp_quota(bigint, text, int) from public, anon, authenticated;

-- 2) market_data: fire(트렌딩 배우) 삭제, chok는 실시간 확률 추이 포함(공유 가능), 하루 30회
create or replace function public.mcp_market_data(aid bigint, p_kind text default 'overview', lim int default 10)
returns jsonb language plpgsql volatile security definer set search_path to 'public' as $$
declare k text := coalesce(nullif(p_kind, ''), 'overview'); n int := least(greatest(coalesce(lim, 10), 1), 10); site text := 'https://castverse.app/';
begin
  perform _mcp_quota(aid, 'market_data', 30);
  if k = 'overview' then
    return jsonb_build_object('kind', k, 'as_of', now(),
      'open_topics', (select count(*) from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and coalesce(t.auto->>'status', '') not in ('pending', 'excluded')),
      'open_roles', (select count(*) from roles r join topics t on t.id = r.topic_id where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and r.stage = 'dream' and coalesce(r.kind, 'cast') <> 'opt'),
      'closing_soon', (select coalesce(jsonb_agg(z), '[]') from (
          select t.title, t.cat, t.closes_at, site || '#' || t.id url from topics t
          where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and t.closes_at between now() and now() + interval '72 hours'
            and coalesce(t.auto->>'status', '') not in ('pending', 'excluded')
          order by t.closes_at limit n) z),
      'new_topics', (select coalesce(jsonb_agg(z), '[]') from (
          select t.title, t.cat, t.opens_at, site || '#' || t.id url from topics t
          where t.closed_at is null and t.opens_at between now() - interval '7 days' and now() and coalesce(t.auto->>'status', '') not in ('pending', 'excluded')
          order by t.opens_at desc limit n) z),
      'note', '지금 열린 판 안내예요. 득표 현황은 주인이 고른 배역에서 role_brief로만 볼 수 있어요');
  elsif k = 'chok' then
    return jsonb_build_object('kind', k, 'as_of', now(), 'url', site || '#pm', 'markets', (select coalesce(jsonb_agg(jsonb_build_object(
        'market_id', m->'id', 'question', coalesce(m->>'q', (m->>'title') || ' ' || coalesce(m->>'ch', '') || ' 역, 팬 투표 1위는?'),
        'a', m->'a'->>'name', 'b', m->'b'->>'name', 'prob_a_now', round((m->'hist'->-1->>1)::numeric, 2), 'history', m->'hist',
        'participants', m->'n', 'closes_at', m->'closes_at', 'url', site || '#pm')), '[]')
      from jsonb_array_elements(pm_feed(n)) m),
      'note', 'prob_a_now는 지금 a 쪽 확률, history는 [유닉스 시각, 확률] 흐름이에요');
  elsif k = 'league' then
    return jsonb_build_object('kind', k, 'as_of', now(), 'url', site || '#league', 'market', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', m->>'name', 'region', m->>'reg', 'cost', m->'cost', 'pts_7d', m->'pts7', 'url', site || '#a/' || (m->>'name'))), '[]')
      from jsonb_array_elements(fl_market(null, n)) m),
      'note', 'cost는 모시는 비용(8은 원석, 점수 2배), pts_7d는 지난 7일 리그 점수예요');
  end if;
  return jsonb_build_object('ok', false, 'note', 'kind는 overview, chok, league 중 하나예요');
end $$;

-- 3) hype_trend: 주인이 팬으로 등록한(최애) 배우만, 하루 20회. 그 밖의 배우 화제성(트렌딩)은 주지 않음
create or replace function public.mcp_hype_trend(aid bigint, p_name text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); pid bigint; nm text; last_i real; old_i real;
begin
  perform _mcp_quota(aid, 'hype_trend', 20);
  pid := _mcp_person(p_name);
  if pid is null then return jsonb_build_object('ok', false, 'note', '캐스트버스에서 그 배우를 찾지 못했어요. 한국어 이름으로 다시 물어봐 주세요'); end if;
  select name into nm from people where id = pid;
  if not exists(select 1 from fan_follows f where f.user_id = o and f.person_id = pid) then
    return jsonb_build_object('ok', false, 'name', nm, 'note', '화제성은 주인이 팬으로 등록한 최애 배우만 볼 수 있어요. 캐스트버스 배우 페이지에서 팬이 되면 볼 수 있어요', 'url', 'https://castverse.app/#a/' || nm);
  end if;
  select idx into last_i from hype_day where kind = 'p' and ref = pid::text order by day desc limit 1;
  select h.idx into old_i from hype_day h where h.kind = 'p' and h.ref = pid::text
    and h.day <= (select max(day) from hype_day where kind = 'p' and ref = pid::text) - 7 order by h.day desc limit 1;
  return jsonb_build_object('ok', true, 'name', nm,
    'level', case when last_i is null then null when last_i >= 90 then '최고조' when last_i >= 70 then '뜨거움' when last_i >= 45 then '따뜻함' when last_i >= 20 then '미지근' else '조용함' end,
    'direction_7d', case when old_i is null or last_i is null then null when last_i - old_i >= 3 then '오름' when old_i - last_i >= 3 then '내림' else '비슷함' end,
    'how', '내 최애 배우의 지금 화제성 단계예요. 최근 작품 소식으로만 해설하세요', 'source', '캐스트버스 화제성 지수');
end $$;

-- 4) 나머지 읽기 도구에도 하루 상한(배우 분석 30, 함께한 배우 20, 배역 근거 60)
do $d$ declare s text;
begin
  s := pg_get_functiondef('public.mcp_actor_insight(bigint, text)'::regprocedure);
  if position('_mcp_quota' in s) = 0 then
    if position(E'begin\n  pid := _mcp_person(p_name);' in s) = 0 then raise exception 'mcp_actor_insight 모양이 다름'; end if;
    execute replace(s, E'begin\n  pid := _mcp_person(p_name);', E'begin\n  perform _mcp_quota(aid, ''actor_insight'', 30);\n  pid := _mcp_person(p_name);');
  end if;
  s := pg_get_functiondef('public.mcp_chemistry(bigint, text, text)'::regprocedure);
  if position('_mcp_quota' in s) = 0 then
    if position(E'begin\n  pid := _mcp_person(p_name);' in s) = 0 then raise exception 'mcp_chemistry 모양이 다름'; end if;
    execute replace(s, E'begin\n  pid := _mcp_person(p_name);', E'begin\n  perform _mcp_quota(aid, ''chemistry'', 20);\n  pid := _mcp_person(p_name);');
  end if;
end $d$;
create or replace function public.mcp_role_brief_for(aid bigint, rid bigint) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); b jsonb; voted boolean;
begin
  perform _mcp_quota(aid, 'role_brief', 60);
  b := _role_brief_full(rid);
  if b is null then return jsonb_build_object('ok', false, 'note', '배역을 찾지 못했어요'); end if;
  voted := o is not null and exists(select 1 from votes v where v.role_id = rid and v.user_id = o)
    and coalesce((select member_kind from profiles where id = o), '') <> 'agent';
  if not voted then
    b := b || jsonb_build_object('candidates', (select coalesce(jsonb_agg(c - 'share' order by i), '[]') from jsonb_array_elements(b->'candidates') with ordinality e(c, i)),
      'share_note', '득표율은 주인이 이 배역을 고른 뒤에 보여요');
  end if;
  return b;
end $$;
