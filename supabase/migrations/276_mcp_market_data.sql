-- 12/11 David: AI를 잘 쓰는 사람일수록 캐스트버스 데이터로 분석, 지표 추적, 인포그래픽 같은 부가 콘텐츠를 즐기고
-- 다시 앱에 와서 투표, 영입, 촉을 하는 루프. 남의 개인 기록은 빼고 전체 현황과 촉, 리그, 화력 메타 데이터만.
-- MCP 도구 market_data(read:public). 이름 있는 리더보드, 개인별 표는 내지 않음. 배역 득표율은 투표자 20명 이상일 때만
-- 테스트 계정(profiles.test_tag) 표는 셈에서 뺌. 모든 항목에 앱으로 돌아가는 주소(url)
create or replace function public.mcp_market_data(aid bigint, p_kind text default 'overview', lim int default 10)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare k text := coalesce(nullif(p_kind, ''), 'overview'); vo int; o jsonb; n int := least(greatest(coalesce(lim, 10), 1), 30); site text := 'https://castverse.app/';
begin
  if k = 'overview' then
    -- 지난 7일 투표자가 20명 미만이면 표 수는 숨김(몇 명뿐일 때 개인 활동이 드러나지 않게). 순서와 목록은 그대로
    vo := (select count(distinct v.user_id) from votes v left join profiles p on p.id = v.user_id where v.created_at > now() - interval '7 days' and p.test_tag is null);
    o := jsonb_build_object('kind', k, 'as_of', now(),
      'open_topics', (select count(*) from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and coalesce(t.auto->>'status', '') not in ('pending', 'excluded')),
      'open_roles', (select count(*) from roles r join topics t on t.id = r.topic_id where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and r.stage = 'dream' and coalesce(r.kind, 'cast') <> 'opt'),
      'votes_7d', (select count(*) from votes v left join profiles p on p.id = v.user_id where v.created_at > now() - interval '7 days' and p.test_tag is null),
      'voters_7d', vo,
      'hot_topics', (select coalesce(jsonb_agg(z), '[]') from (
          select t.title, t.cat, count(v.*) votes_7d, t.closes_at, site || '#' || t.id url
          from topics t join roles r on r.topic_id = t.id join votes v on v.role_id = r.id left join profiles p on p.id = v.user_id
          where t.closed_at is null and v.created_at > now() - interval '7 days' and p.test_tag is null
          group by t.id order by count(v.*) desc limit n) z),
      'closing_soon', (select coalesce(jsonb_agg(z), '[]') from (
          select t.title, t.cat, t.closes_at, site || '#' || t.id url from topics t
          where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and t.closes_at between now() and now() + interval '72 hours'
            and coalesce(t.auto->>'status', '') not in ('pending', 'excluded')
          order by t.closes_at limit n) z),
      'new_topics', (select coalesce(jsonb_agg(z), '[]') from (
          select t.title, t.cat, t.opens_at, site || '#' || t.id url from topics t
          where t.closed_at is null and t.opens_at between now() - interval '7 days' and now() and coalesce(t.auto->>'status', '') not in ('pending', 'excluded')
          order by t.opens_at desc limit n) z),
      'note', '전체 현황 집계예요. 개인 기록은 들어 있지 않아요');
    if vo < 20 then
      o := o - 'votes_7d' - 'voters_7d' || jsonb_build_object('hot_topics', (select coalesce(jsonb_agg(h - 'votes_7d'), '[]') from jsonb_array_elements(o->'hot_topics') h), 'counts_hidden', '지난 7일 투표자가 20명 미만이라 표 수는 숨겼어요');
    end if;
    return o;
  elsif k = 'roles' then
    -- 투표자 20명 이상 배역만 상위 3 후보 득표율
    return jsonb_build_object('kind', k, 'as_of', now(), 'min_voters', 20, 'roles', (select coalesce(jsonb_agg(z), '[]') from (
      select t.title, r.ch role, r.orig original_actor, s.voters, site || '#' || t.id url,
        (select jsonb_agg(jsonb_build_object('name', c.name, 'share', round(x.w * 100.0 / nullif(s.w, 0), 1)) order by x.w desc)
           from (select v.candidate_id, sum(v.weight) w from votes v left join profiles p on p.id = v.user_id where v.role_id = r.id and p.test_tag is null group by 1 order by 2 desc limit 3) x
           join candidates c on c.id = x.candidate_id) top3
      from roles r join topics t on t.id = r.topic_id
      join lateral (select count(distinct v.user_id) voters, sum(v.weight) w from votes v left join profiles p on p.id = v.user_id where v.role_id = r.id and p.test_tag is null) s on true
      where t.closed_at is null and r.stage = 'dream' and s.voters >= 20
      order by s.voters desc limit n) z));
  elsif k = 'chok' then
    return jsonb_build_object('kind', k, 'as_of', now(), 'url', site || '#pm', 'markets', (select coalesce(jsonb_agg(jsonb_build_object(
        'market_id', m->'id', 'question', coalesce(m->>'q', (m->>'title') || ' ' || coalesce(m->>'ch', '') || ' 역, 팬 투표 1위는?'),
        'a', m->'a'->>'name', 'b', m->'b'->>'name', 'prob_a', (m->'hist'->-1->>1)::numeric, 'history', m->'hist',
        'participants', m->'n', 'closes_at', m->'closes_at', 'url', site || '#pm')), '[]')
      from jsonb_array_elements(pm_feed(n)) m),
      'note', 'prob_a는 참여자들이 건 포인트로 본 a 쪽 확률이에요. history는 [유닉스 시각, 확률]');
  elsif k = 'league' then
    return jsonb_build_object('kind', k, 'as_of', now(), 'url', site || '#league', 'market', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', m->>'name', 'region', m->>'reg', 'cost', m->'cost', 'pts_7d', m->'pts7', 'adds_this_week', m->'adds', 'open_races', m->'races',
        'weekly_pts', (select jsonb_agg(jsonb_build_object('week_from', h->>'from', 'pts', h->'pts')) from jsonb_array_elements(m->'hist') h),
        'url', site || '#a/' || (m->>'name'))), '[]')
      from jsonb_array_elements(fl_market(null, n)) m),
      'note', 'cost는 모시는 비용(8은 원석, 점수 2배), pts_7d는 지난 7일 점수. 매니저 개인 순위는 넣지 않아요');
  elsif k = 'fire' then
    return jsonb_build_object('kind', k, 'as_of', now(), 'url', site || '#rank', 'actors', (select coalesce(jsonb_agg(jsonb_build_object(
        'rank', f->'rank', 'name', f->>'name', 'score', f->'score', 'change_1d', f->'d1', 'score_7d', f->'s7', 'fans', f->'fans', 'votes', f->'votes',
        'daily_14d', f->'spark', 'event', f->'ev'->>'title', 'url', site || '#a/' || (f->>'name'))), '[]')
      from jsonb_array_elements(fire_board(n)) f),
      'note', '화력은 팬 수와 받은 표로 계산해요. daily_14d는 최근 14일 점수 흐름');
  end if;
  return jsonb_build_object('ok', false, 'note', 'kind는 overview, roles, chok, league, fire 중 하나예요');
end $$;
revoke all on function public.mcp_market_data(bigint, text, int) from public, anon, authenticated;
grant execute on function public.mcp_market_data(bigint, text, int) to service_role;
