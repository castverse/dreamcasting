-- 12/11 David 결정: 핵심 해자(누가 어떤 배역, 배우, 작품을 좋아하는지 같은 심층 선호 데이터)는 어떤 형태로든 개별 유저에게 주지 않음.
-- 유저와 유저의 AI에게는 본인의 흥미와 투표 콘텐츠에 붙는 부가 정보만. 심층 데이터는 데이터 상품(mart, 관리자 mart_export) 전용 수익원
-- 이 마이그레이션은 AI 에이전트 쪽(MCP)을 먼저 막음. 기준:
--   1) 대량, 시계열, 교차 집계를 내지 않음(배역별 득표율 목록, 확률과 화력의 시간 흐름, 영입 추이)
--   2) 득표율은 주인이 이미 표를 낸 배역에서만(사이트에서 고른 뒤 결과를 보는 것과 같음)
--   3) 지금 한 장면의 게임 정보(열린 판, 마감, 촉의 현재 확률, 영입 비용과 지난 7일 점수, 화력 순위)는 그대로. 플레이에 필요하므로

-- 1. market_data: roles 삭제, 시계열 삭제, 표 수 삭제, 한 번에 최대 10개
create or replace function public.mcp_market_data(aid bigint, p_kind text default 'overview', lim int default 10)
returns jsonb language plpgsql volatile security definer set search_path to 'public' as $$
declare k text := coalesce(nullif(p_kind, ''), 'overview'); n int := least(greatest(coalesce(lim, 10), 1), 10); site text := 'https://castverse.app/';
begin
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
        'a', m->'a'->>'name', 'b', m->'b'->>'name', 'prob_a_now', round((m->'hist'->-1->>1)::numeric, 2),
        'closes_at', m->'closes_at', 'url', site || '#pm')), '[]')
      from jsonb_array_elements(pm_feed(n)) m),
      'note', 'prob_a_now는 지금 시점의 a 쪽 확률이에요(지난 흐름은 제공하지 않아요)');
  elsif k = 'league' then
    return jsonb_build_object('kind', k, 'as_of', now(), 'url', site || '#league', 'market', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', m->>'name', 'region', m->>'reg', 'cost', m->'cost', 'pts_7d', m->'pts7', 'url', site || '#a/' || (m->>'name'))), '[]')
      from jsonb_array_elements(fl_market(null, n)) m),
      'note', 'cost는 모시는 비용(8은 원석, 점수 2배), pts_7d는 지난 7일 점수예요');
  elsif k = 'fire' then
    return jsonb_build_object('kind', k, 'as_of', now(), 'url', site || '#rank', 'actors', (select coalesce(jsonb_agg(jsonb_build_object(
        'rank', f->'rank', 'name', f->>'name', 'change_1d', f->'d1', 'event', f->'ev'->>'title', 'url', site || '#a/' || (f->>'name'))), '[]')
      from jsonb_array_elements(fire_board(n)) f),
      'note', '지금 화력 순위예요(점수 흐름은 제공하지 않아요)');
  end if;
  return jsonb_build_object('ok', false, 'note', 'kind는 overview, chok, league, fire 중 하나예요');
end $$;
revoke all on function public.mcp_market_data(bigint, text, int) from public, anon, authenticated;
grant execute on function public.mcp_market_data(bigint, text, int) to service_role;

-- 2. role_brief(MCP용): 득표율은 주인이 이미 고른 배역에서만. buddy_brief(우리 서버 AI)가 쓰는 mcp_role_brief(rid)는 그대로 둠
create or replace function public.mcp_role_brief_for(aid bigint, rid bigint) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); b jsonb := mcp_role_brief(rid); voted boolean;
begin
  if b is null then return jsonb_build_object('ok', false, 'note', '배역을 찾지 못했어요'); end if;
  -- AI 회원(member_kind agent)은 AI가 직접 표를 내므로 표를 낸 뒤에도 득표율을 주지 않음(배역마다 표를 내고 득표율을 모으는 길을 막음)
  voted := o is not null and exists(select 1 from votes v where v.role_id = rid and v.user_id = o)
    and coalesce((select member_kind from profiles where id = o), '') <> 'agent';
  if not voted then
    b := b || jsonb_build_object('candidates', (select coalesce(jsonb_agg(c - 'share' order by i), '[]') from jsonb_array_elements(b->'candidates') with ordinality e(c, i)),
      'share_note', '득표율은 주인이 이 배역을 고른 뒤에 보여요');
  end if;
  return b;
end $$;
revoke all on function public.mcp_role_brief_for(bigint, bigint) from public, anon, authenticated;
grant execute on function public.mcp_role_brief_for(bigint, bigint) to service_role;

-- 3. hype_trend: 35일 일별 흐름 삭제(지금 값, 단계, 7일 변화만)
create or replace function public.mcp_hype_trend(aid bigint, p_name text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); pid bigint; nm text; last_i real; old_i real;
begin
  pid := _mcp_person(p_name);
  if pid is null then return jsonb_build_object('ok', false, 'note', '캐스트버스에서 그 배우를 찾지 못했어요. 한국어 이름으로 다시 물어봐 주세요'); end if;
  select name into nm from people where id = pid;
  select idx into last_i from hype_day where kind = 'p' and ref = pid::text order by day desc limit 1;
  select h.idx into old_i from hype_day h where h.kind = 'p' and h.ref = pid::text
    and h.day <= (select max(day) from hype_day where kind = 'p' and ref = pid::text) - 7 order by h.day desc limit 1;
  return jsonb_build_object('ok', true, 'name', nm,
    'now', last_i, 'as_of', (select max(day) from hype_day where kind = 'p' and ref = pid::text), 'change_7d', case when old_i is not null then round((last_i - old_i)::numeric, 1) end,
    'level', case when last_i is null then null when last_i >= 90 then '최고조' when last_i >= 70 then '뜨거움' when last_i >= 45 then '따뜻함' when last_i >= 20 then '미지근' else '조용함' end,
    'how', '지수는 0~100(캐스트버스가 기사, 검색, 팬 활동을 합쳐 매일 계산). 지금 단계와 최근 작품 소식으로만 해설하세요',
    'source', '캐스트버스 화제성 지수');
end $$;
