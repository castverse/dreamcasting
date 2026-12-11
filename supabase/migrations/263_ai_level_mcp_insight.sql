-- 12/10 David 승인 이슈 #54 1, 3(글 버전), 4, 7번: AI 연동 수준과 MCP 데이터 질문 도구
-- 원칙: 숫자는 서버가 계산하고 AI는 해설만. 배우 사진 없음. TMDB 원자료를 통째로 넘기지 않고 분석 결과 + 짧은 사실 + 출처
-- 표와 열 변경 없음(함수만). 리포트 열람은 Edge Function mcp가 이미 남기는 agent_acts(tool 이름)로 집계함.
-- ux_events에 넣으면 방문, 활성 회원 지표(ops_bi, buddy_daily 등)가 AI 호출로 부풀어서 넣지 않음(리뷰 지적 2)
-- 번호: 261 share_land(#53), 262 topic_recent_hide(#56)

-- 1. 연동 수준: 0 사이트만, 1 취향 카드 가져옴, 2 커넥터 연결(짝꿍 house 제외), 3 커넥터 + 최근 4주 매주 MCP 사용
create or replace function public._ai_level(p_uid uuid) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with s as (
    select exists(select 1 from user_taste_src where user_id = p_uid and src = 'ai_import' and status = 'ok' and data is not null) card,
      exists(select 1 from agents where owner = p_uid and provider <> 'house' and revoked_at is null) conn,
      (select count(distinct floor(extract(epoch from now() - a.created_at) / 604800))::int from agent_acts a
         where a.agent_id in (select g.id from agents g where g.owner = p_uid and g.provider <> 'house')
           and a.created_at > now() - interval '28 days') wk)
  select jsonb_build_object(
    'level', case when conn and wk >= 4 then 3 when conn then 2 when card then 1 else 0 end,
    'taste_card', card, 'connector', conn, 'active_weeks', wk,
    'next', case when conn and wk >= 4 then null
      when conn then '최근 4주 동안 매주 한 번 이상 내 AI로 캐스트버스를 써 보세요'
      when card then 'AI 앱에 캐스트버스 커넥터를 연결해 보세요'
      else '내 AI에게 취향 카드를 받아 캐스트버스로 가져와 보세요' end)
  from s $$;
revoke all on function public._ai_level(uuid) from public, anon, authenticated;

create or replace function public.my_ai_level() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when auth.uid() is null then null else _ai_level(auth.uid()) end $$;
revoke all on function public.my_ai_level() from public, anon;
grant execute on function public.my_ai_level() to authenticated;

-- 공통: 에이전트 주인 확인, 배우 이름 찾기
create or replace function public._mcp_owner(aid bigint) returns uuid language plpgsql stable security definer set search_path to 'public' as $$
declare o uuid;
begin
  select owner into o from agents where id = aid and revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  return o;
end $$;
revoke all on function public._mcp_owner(bigint) from public, anon, authenticated;

create or replace function public._mcp_person(p_name text) returns bigint language sql stable security definer set search_path to 'public' as $$
  -- 이름 그대로, 별칭, 영어 이름(대소문자만 무시, 패턴 아님), 중화권 "한자 (발음)" 이름의 괄호 앞뒤. 세상을 떠난 배우도 찾음(사이트 배우 페이지와 같게)
  with q as (select btrim(p_name) n)
  select x.id from people x, q
  where q.n <> '' and not coalesce(x.blocked, false)
    and (x.name = q.n or q.n = any(coalesce(x.aliases, '{}')) or lower(x.name_en) = lower(q.n)
      or regexp_replace(x.name, '\s*\(.*\)$', '') = q.n or substring(x.name from '\(([^()]+)\)\s*$') = q.n)
  order by (x.name = q.n) desc, x.pop desc nulls last limit 1 $$;
revoke all on function public._mcp_person(text) from public, anon, authenticated;


-- 배역 결 코드 설명(156 roles.rtype, 155 film_type과 같은 축)
create or replace function public._rtype_words(c text) returns text language sql immutable as $$
  select case when c is null or length(c) <> 4 then null else
    (case substr(c,1,1) when 'W' then '다정한' else '냉정한' end) || ', ' ||
    (case substr(c,2,1) when 'L' then '밝은' else '그늘 있는' end) || ', ' ||
    (case substr(c,3,1) when 'M' then '머리 쓰는' else '몸 던지는' end) || ', ' ||
    (case substr(c,4,1) when 'G' then '지키는' else '차지하는' end) end $$;

-- 4-1. actor_insight: 필모 분석과 배역 결
create or replace function public.mcp_actor_insight(aid bigint, p_name text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); pid bigint; p people; t jsonb; out jsonb;
begin
  pid := _mcp_person(p_name);
  if pid is null then return jsonb_build_object('ok', false, 'note', '캐스트버스에서 그 배우를 찾지 못했어요. 한국어 이름으로 다시 물어봐 주세요'); end if;
  select * into p from people where id = pid;
  t := actor_types(pid);
  out := jsonb_build_object('ok', true, 'name', p.name, 'url', 'https://castverse.app/#a/' || p.name,
    'remembered', p.died is not null, 'acting_works', p.profile->'n_works', 'debut_year', p.profile->'first_year', 'fans', coalesce(p.fans, 0),
    'role_type', case when coalesce((t->>'n')::int, 0) = 0 then null else jsonb_build_object(
      'analyzed_roles', t->'n', 'main_type', t->'top', 'main_type_words', _rtype_words(t->>'top'),
      'count_by_type', t->'by',
      'axes_pct', jsonb_build_object('다정한', t->'axes'->0, '밝은', t->'axes'->1, '머리 쓰는', t->'axes'->2, '지키는', t->'axes'->3)) end,
    'recent_roles', (select coalesce(jsonb_agg(jsonb_build_object('title', x->>'title', 'year', x->'year', 'role', coalesce((select w->>'ch' from jsonb_array_elements(coalesce(p.profile->'works', '[]')) w where w->>'title' = x->>'title' and coalesce(w->>'ch', '') <> '' limit 1), x->>'ch'), 'type', x->>'code')), '[]')
       from (select x from jsonb_array_elements(coalesce(t->'all', '[]')) x limit 6) z),
    'open_castings', (select coalesce(jsonb_agg(jsonb_build_object('work', tp.title, 'role', r.ch, 'url', 'https://castverse.app/#' || tp.id)), '[]')
       from (select distinct on (r.id) r.id, r.ch, r.topic_id from candidates c join roles r on r.id = c.role_id
             where c.person_id = pid and c.in_set and r.stage in ('dream', 'rumor') and role_open(r.id) order by r.id limit 8) r
       join topics tp on tp.id = r.topic_id),
    'type_legend', '결 코드 4글자: W 다정한/C 냉정한, L 밝은/D 그늘 있는, M 머리 쓰는/P 몸 던지는, G 지키는/A 차지하는',
    'how', '숫자는 캐스트버스가 계산한 값이에요. 주인에게는 연기 결과 대표 배역으로 풀어 설명하고, 배우를 깎아내리거나 사생활은 다루지 마세요. 나이와 출생연도는 말하지 마세요',
    'source', '출연 기록 TMDB, 배역 결 분석 캐스트버스');
  return out;
end $$;
revoke all on function public.mcp_actor_insight(bigint, text) from public, anon, authenticated;

-- 4-2. chemistry: 자주 함께 나온 배우, 두 배우의 함께한 작품
create or replace function public.mcp_chemistry(aid bigint, p_name text, p_with text default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); pid bigint; wid bigint; nm text; out jsonb;
begin
  pid := _mcp_person(p_name);
  if pid is null then return jsonb_build_object('ok', false, 'note', '캐스트버스에서 그 배우를 찾지 못했어요. 한국어 이름으로 다시 물어봐 주세요'); end if;
  select name into nm from people where id = pid;
  if coalesce(btrim(p_with), '') <> '' then
    wid := _mcp_person(p_with);
    if wid is null then return jsonb_build_object('ok', false, 'note', '함께 볼 배우를 찾지 못했어요'); end if;
    out := jsonb_build_object('ok', true, 'pair', jsonb_build_array(nm, (select name from people where id = wid)),
      'together', (select coalesce(jsonb_agg(jsonb_build_object('title', w.title, 'year', w.year) order by w.year desc nulls last), '[]')
         from (select distinct c1.work_id from credit c1 join credit c2 on c2.work_id = c1.work_id and c2.person_id = wid
               where c1.person_id = pid and not coalesce(c1.anthology, false) and coalesce(c1.ord, 99) <= 12 and coalesce(c2.ord, 99) <= 12) s
         join work w on w.id = s.work_id),
      'couple_votes', (select jsonb_build_object('rooms', count(distinct r.topic_id))
         from candidates a join candidates b on b.person_id = wid join roles r on r.id = a.role_id join roles r2 on r2.id = b.role_id and r2.topic_id = r.topic_id
         where a.person_id = pid and a.in_set and b.in_set and r.id <> r2.id));
  else
    out := jsonb_build_object('ok', true, 'name', nm,
      'frequent_costars', (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'works_together', c.n,
            'titles', (select coalesce(jsonb_agg(x->>'t'), '[]') from (select x from jsonb_array_elements(coalesce(c.works, '[]')) x limit 4) z))), '[]')
         from costars(pid, 8) c));
  end if;
  out := out || jsonb_build_object('how', '함께한 작품 수와 제목은 사실이에요. 호흡은 작품 속 관계로만 설명하고 실제 사생활과 연결하지 마세요', 'source', '출연 기록 TMDB');
  return out;
end $$;
revoke all on function public.mcp_chemistry(bigint, text, text) from public, anon, authenticated;

-- 4-3. hype_trend: 화제성 지수 추이(hype_day, 0~100)
create or replace function public.mcp_hype_trend(aid bigint, p_name text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); pid bigint; nm text; last_i real; old_i real; out jsonb;
begin
  pid := _mcp_person(p_name);
  if pid is null then return jsonb_build_object('ok', false, 'note', '캐스트버스에서 그 배우를 찾지 못했어요. 한국어 이름으로 다시 물어봐 주세요'); end if;
  select name into nm from people where id = pid;
  select idx into last_i from hype_day where kind = 'p' and ref = pid::text order by day desc limit 1;
  select h.idx into old_i from hype_day h where h.kind = 'p' and h.ref = pid::text
    and h.day <= (select max(day) from hype_day where kind = 'p' and ref = pid::text) - 7 order by h.day desc limit 1;
  out := jsonb_build_object('ok', true, 'name', nm,
    'now', last_i, 'as_of', (select max(day) from hype_day where kind = 'p' and ref = pid::text), 'change_7d', case when old_i is not null then round((last_i - old_i)::numeric, 1) end,
    'level', case when last_i is null then null when last_i >= 90 then '최고조' when last_i >= 70 then '뜨거움' when last_i >= 45 then '따뜻함' when last_i >= 20 then '미지근' else '조용함' end,
    'series', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'idx', idx) order by day), '[]')
       from hype_day where kind = 'p' and ref = pid::text and day > current_date - 35),
    'how', '지수는 0~100(캐스트버스가 기사, 검색, 팬 활동을 합쳐 매일 계산). 오르내림과 그 무렵 작품 소식으로만 해설하세요',
    'source', '캐스트버스 화제성 지수');
  return out;
end $$;
revoke all on function public.mcp_hype_trend(bigint, text) from public, anon, authenticated;

-- 주인 취향 결 코드: user_taste가 있으면 그것, 없으면 고른 배역의 결(roles.rtype) 축별 다수
create or replace function public._owner_code(o uuid) returns text language sql stable security definer set search_path to 'public' as $$
  select coalesce((select code from user_taste where user_id = o and code ~ '^[WC][LD][MP][GA]$' and (_taste_on('user_taste', o) or _taste_on('taste_import', o))),
    (select case when count(*) < 3 then null else
       (case when count(*) filter (where substr(r.rtype,1,1) = 'W') * 2 >= count(*) then 'W' else 'C' end) ||
       (case when count(*) filter (where substr(r.rtype,2,1) = 'L') * 2 >= count(*) then 'L' else 'D' end) ||
       (case when count(*) filter (where substr(r.rtype,3,1) = 'M') * 2 >= count(*) then 'M' else 'P' end) ||
       (case when count(*) filter (where substr(r.rtype,4,1) = 'G') * 2 >= count(*) then 'G' else 'A' end) end
     from votes v join roles r on r.id = v.role_id where v.user_id = o and r.rtype ~ '^[WC][LD][MP][GA]$')) $$;
revoke all on function public._owner_code(uuid) from public, anon, authenticated;

-- 4-4. taste_match(= 발견 리포트 글 버전): 주인 결과 맞는데 아직 모르는 배우, 아직 안 고른 배역
create or replace function public.mcp_taste_match(aid bigint, lim int default 5) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); c text; v_n int := least(greatest(coalesce(lim, 5), 1), 10); out jsonb;
begin
  c := _owner_code(o);
  if c is null then return jsonb_build_object('ok', false, 'note', '아직 주인의 취향 결을 계산할 표가 부족해요. 배역을 몇 개 더 고르면 맞춤 추천이 나와요', 'url', 'https://castverse.app/'); end if;
  out := jsonb_build_object('ok', true, 'taste_type', c, 'taste_words', _rtype_words(c),
    'actors', (select coalesce(jsonb_agg(z.j), '[]') from (
       select jsonb_build_object('name', p.name, 'url', 'https://castverse.app/#a/' || p.name, 'same_type_roles', f.k, 'analyzed_roles', f.tot,
         'example_roles', (select coalesce(jsonb_agg(e.title || ' ' || coalesce((select w->>'ch' from jsonb_array_elements(coalesce(p.profile->'works', '[]')) w where w->>'title' = e.title and coalesce(w->>'ch', '') <> '' limit 1), e.ch, '')), '[]') from (select title, ch from film_type x where x.person_id = f.person_id and x.code = c order by year desc nulls last limit 2) e),
         'why', '주인이 끌리는 ' || _rtype_words(c) || ' 인물을 ' || f.k || '번 연기') j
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
    'how', '배우와 배역마다 근거 한 줄로 소개하고, 판 주소를 함께 줘 주인이 직접 고르게 하세요. 배우 사진은 보내지 않아요',
    'source', '배역 결 분석 캐스트버스, 출연 기록 TMDB');
  return out;
end $$;
revoke all on function public.mcp_taste_match(bigint, int) from public, anon, authenticated;

-- 3-1. taste_dna(취향 DNA 글 버전): 4축, 연동 수준, 내 픽 공통 결, 전체와 가장 다르게 고른 배역 5개(표 5개 이상인 배역)
create or replace function public.mcp_taste_dna(aid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare o uuid := _mcp_owner(aid); u user_taste; out jsonb;
begin
  -- 취향 프로필은 스위치가 켜졌을 때만, 읽기 전에 my_user_taste와 같은 기준으로 새로 계산(리뷰 지적 1)
  if _taste_on('user_taste', o) or _taste_on('taste_import', o) then
    begin
      if exists(select 1 from user_taste where user_id = o and (dirty_at <= clock_timestamp() or updated_at < now() - interval '1 day'))
         or not exists(select 1 from user_taste where user_id = o) then perform taste_recompute(o); end if;
    exception when others then null;
    end;
    select * into u from user_taste where user_id = o;
  end if;
  out := jsonb_build_object('ok', true, 'owner', (select nickname from profiles where id = o),
    'ai_level', _ai_level(o),
    'taste_type', _owner_code(o), 'taste_words', _rtype_words(_owner_code(o)),
    'axes', case when u.user_id is null then null else jsonb_build_object('다정한(+)/냉정한(-)', u.wc, '밝은(+)/그늘 있는(-)', u.ld, '머리 쓰는(+)/몸 던지는(-)', u.mp, '지키는(+)/차지하는(-)', u.ga,
       '원작과 닮은(+)/연기 잘하는(-)', u.orig, '스타(+)/신인(-)', u.star) end,
    'genres', case when u.user_id is null then null else u.genres end,
    'votes', (select count(*) from votes where user_id = o),
    'common_types', (select coalesce(jsonb_agg(jsonb_build_object('type', rtype, 'words', _rtype_words(rtype), 'roles', k) order by k desc), '[]')
       from (select r.rtype, count(*) k from votes v join roles r on r.id = v.role_id where v.user_id = o and r.rtype ~ '^[WC][LD][MP][GA]$' group by r.rtype order by count(*) desc limit 3) z),
    'unique_picks', (select coalesce(jsonb_agg(jsonb_build_object('work', z.title, 'role', z.ch, 'my_pick', z.name, 'share_pct', z.pct, 'url', 'https://castverse.app/#' || z.tid) order by z.pct), '[]')
       from (select t.title, t.id tid, r.ch, cd.name,
               round(100.0 * (select coalesce(sum(v2.weight), 0) from votes v2 left join profiles q2 on q2.id = v2.user_id where v2.role_id = v.role_id and v2.candidate_id = v.candidate_id and q2.test_tag is distinct from 'qa')
                 / nullif((select sum(v3.weight) from votes v3 left join profiles q3 on q3.id = v3.user_id where v3.role_id = v.role_id and q3.test_tag is distinct from 'qa'), 0)) pct
             from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id join candidates cd on cd.id = v.candidate_id
             where v.user_id = o and (select coalesce(sum(v4.weight), 0) from votes v4 left join profiles q4 on q4.id = v4.user_id where v4.role_id = v.role_id and q4.test_tag is distinct from 'qa') >= 5
             order by pct asc nulls last limit 5) z),
    'how', '숫자는 캐스트버스가 계산했어요. 축 값은 -1~1. 주인에게 취향을 이야기처럼 풀어 주고, unique_picks는 "남들과 다른 눈"으로 칭찬하는 톤으로. 다른 배우를 깎아내리지 마세요',
    'url', 'https://castverse.app/#me');
  return out;
end $$;
revoke all on function public.mcp_taste_dna(bigint) from public, anon, authenticated;
