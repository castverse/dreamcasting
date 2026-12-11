-- 256 (12/10, 이슈 #32 3단계): AI 취향 가져오기
-- 흐름: 화면이 복사용 프롬프트(한국어, 영어)를 주고, 유저가 자기 AI의 답을 붙여 넣으면 Edge Function taste가 정해진 항목만 읽음(원문은 저장하지 않음)
--   → _taste_card_norm이 정해진 항목만 남기고 작품, 배우를 우리 DB에 연결 → 화면 "이렇게 이해했어요" 칩(모두 켠 채, 틀린 것만 뺌)
--   → taste_import_save가 user_taste_src(ai_import)에 저장하고 taste_recompute(255)
-- MCP: 외부 AI가 submit_taste_card(권한 write:taste)로 같은 형식을 보내면 바로 반영하지 않고 확인 대기(pending)로 두고, 유저가 칩 화면에서 확인해야 저장
-- 개인 정보는 받지 않음: 형식 밖 항목은 거부, 자유 글(한 줄 요약)은 저장하지 않음. 뺀 칩은 "틀림"일 뿐 싫어함 신호로 쓰지 않음
-- 안전장치: app_config taste_import 스위치(꺼짐). 운영자는 스위치와 상관없이 시험할 수 있음. 무인 적용을 위해 drop 문장 없음
-- 하루 상한(_taste_tick): 붙여 넣기 해석 10번, 확인 화면에서 더하기 30번, MCP 카드 10번, 저장과 빼기 합쳐 10번
-- 12/11 보강(PR #40 재리뷰 보통): 저장, 빼기, 넘기기 모두 로그인과 스위치 확인, 저장과 빼기는 하루 상한, 바뀐 것이 없으면 다시 계산하지 않음,
--   익명 실행 권한 거둠. 저장은 확인 화면에서 고른 작품({tid} 또는 {key}), 배우({pid})만 받고 다시 찾지 않음(찾지 못하면 오류, 조용히 빼지 않음).
--   MCP 카드는 상한을 연결 작업보다 먼저 보고, 확인 대기였던 이전 카드는 pending_prev에 남김

insert into app_config(k, v) values ('taste_import', '{"on": false}'::jsonb) on conflict (k) do nothing;

-- 1. 해석 기록(하루 상한용. 붙여 넣은 글은 저장하지 않음)
create table if not exists public.taste_import_log (
  id bigserial primary key,
  user_id uuid not null,
  via text not null,           -- paste, preview, mcp
  at timestamptz not null default now()
);
create index if not exists taste_import_log_u on public.taste_import_log (user_id, at desc);
alter table public.taste_import_log enable row level security;
revoke all on public.taste_import_log from anon, authenticated;

-- 2. 정해진 항목만 남기고 작품, 배우 연결
--   works: 최대 5(제목 글자 또는 {tid}/{key}), actors: 최대 5(이름 또는 {pid}), genres: 12종, regions: kr/intl/jp/cn, avoid: bad_acting/gore/makjang
--   wc/ld/mp/ga: -1~1 숫자 또는 글자(W/C, L/D, M/P, G/A), orig: -1~1 또는 orig/acting, star: -1~1 또는 star/new
--   그 밖의 키는 거부(summary는 받되 버림)
create or replace function public._taste_card_norm(p_card jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  ok_keys text[] := array['works', 'actors', 'genres', 'regions', 'avoid', 'wc', 'ld', 'mp', 'ga', 'orig', 'star', 'summary'];
  gl text[] := array['로맨스', '코미디', '드라마', '스릴러', '범죄', '미스터리', '액션', '판타지', 'SF', '공포', '사극', '가족'];
  bad text;
  out jsonb := '{}'::jsonb;
  ax text; v jsonb; num real; pos text; neg text;
  w jsonb; ws jsonb; q text; arr jsonb := '[]'::jsonb;
  hit jsonb; pid bigint; pr record;
begin
  if p_card is null or jsonb_typeof(p_card) <> 'object' then raise exception '취향 카드 형식이 올바르지 않아요'; end if;
  select string_agg(k, ', ') into bad from jsonb_object_keys(p_card) k where not (k = any(ok_keys));
  if bad is not null then raise exception '정해진 항목만 받아요(받지 않는 항목: %)', left(bad, 80); end if;

  -- 축(+1 쪽 글자, -1 쪽 글자)
  foreach ax in array array['wc:W:C', 'ld:L:D', 'mp:M:P', 'ga:G:A', 'orig:orig:acting', 'star:star:new'] loop
    pos := split_part(ax, ':', 2); neg := split_part(ax, ':', 3); ax := split_part(ax, ':', 1);
    v := p_card->ax; num := null;
    if v is null or jsonb_typeof(v) = 'null' then continue; end if;
    if jsonb_typeof(v) = 'number' then num := greatest(-1, least(1, (v #>> '{}')::real));
    elsif jsonb_typeof(v) = 'string' then
      num := case when upper(v #>> '{}') = upper(pos) then 1 when upper(v #>> '{}') = upper(neg) then -1
                  when lower(v #>> '{}') in ('', 'both', 'any', 'none', 'unknown') then null
                  else null end;
      if num is null and lower(v #>> '{}') not in ('', 'both', 'any', 'none', 'unknown') then raise exception '값이 올바르지 않아요: %', ax; end if;
    else raise exception '값이 올바르지 않아요: %', ax; end if;
    if num is not null then out := out || jsonb_build_object(ax, round(num::numeric, 2)); end if;
  end loop;

  -- 고정 목록
  if jsonb_typeof(p_card->'genres') = 'array' then
    out := out || jsonb_build_object('genres', coalesce((select jsonb_agg(distinct x) from jsonb_array_elements_text(p_card->'genres') x where x = any(gl)), '[]'::jsonb));
  end if;
  if jsonb_typeof(p_card->'regions') = 'array' then
    out := out || jsonb_build_object('regions', coalesce((select jsonb_agg(distinct x) from jsonb_array_elements_text(p_card->'regions') x where x in ('kr', 'intl', 'jp', 'cn')), '[]'::jsonb));
  end if;
  if jsonb_typeof(p_card->'avoid') = 'array' then
    out := out || jsonb_build_object('avoid', coalesce((select jsonb_agg(distinct x) from jsonb_array_elements_text(p_card->'avoid') x where x in ('bad_acting', 'gore', 'makjang')), '[]'::jsonb));
  end if;

  -- 작품: 판(topics) 먼저, 없으면 원작 사전(ip_work). work_search의 점수 0.9 이상만
  if jsonb_typeof(p_card->'works') = 'array' then
    arr := '[]'::jsonb;
    for w in select x from jsonb_array_elements(p_card->'works') x limit 5 loop
      hit := null;
      if jsonb_typeof(w) = 'object' and w ? 'tid' then
        select jsonb_build_object('tid', t.id, 'title', t.title, 'poster', t.work->>'poster', 'ok', true) into hit
          from topics t where t.id = w->>'tid' and coalesce(t.opens_at, now()) <= now();
        q := left(coalesce(w->>'title', w->>'tid'), 60);
      elsif jsonb_typeof(w) = 'object' and w ? 'key' then
        q := left(coalesce(w->>'title', ''), 60);
        if q <> '' then
          ws := work_search(q);
          select jsonb_build_object('key', x->>'key', 'title', x->>'title', 'year', x->'year', 'poster', x->>'poster', 'ok', true) into hit
            from jsonb_array_elements(coalesce(ws->'works', '[]')) x where x->>'key' = w->>'key' limit 1;
        end if;
      else
        q := left(btrim(coalesce(case when jsonb_typeof(w) = 'string' then w #>> '{}' else w->>'q' end, '')), 60);
        if char_length(q) >= 1 then
          ws := work_search(q);
          select jsonb_build_object('tid', x->>'id', 'title', x->>'title', 'poster', x->>'poster', 'ok', true) into hit
            from jsonb_array_elements(coalesce(ws->'topics', '[]')) x where (x->>'sc')::real >= 0.9 order by (x->>'sc')::real desc limit 1;
          if hit is null then
            select jsonb_build_object('key', x->>'key', 'title', x->>'title', 'year', x->'year', 'poster', x->>'poster', 'ok', true) into hit
              from jsonb_array_elements(coalesce(ws->'works', '[]')) x where (x->>'sc')::real >= 0.9 order by (x->>'sc')::real desc limit 1;
          end if;
        end if;
      end if;
      if coalesce(q, '') = '' and hit is null then continue; end if;
      arr := arr || jsonb_build_array(coalesce(hit, jsonb_build_object('ok', false)) || jsonb_build_object('q', q));
    end loop;
    out := out || jsonb_build_object('works', arr);
  end if;

  -- 배우: 이름, 영어 이름, 다른 이름이 정확히 같은 배우(차단 배우 제외), 여럿이면 인기 순
  if jsonb_typeof(p_card->'actors') = 'array' then
    arr := '[]'::jsonb;
    for w in select x from jsonb_array_elements(p_card->'actors') x limit 5 loop
      hit := null; pid := null;
      if jsonb_typeof(w) = 'object' and (w->>'pid') ~ '^\d{1,12}$' then
        pid := (w->>'pid')::bigint; q := left(coalesce(w->>'name', ''), 40);
        select jsonb_build_object('pid', p.id, 'name', p.name, 'ok', true) into hit from people p where p.id = pid and not coalesce(p.blocked, false);
      else
        q := left(btrim(coalesce(case when jsonb_typeof(w) = 'string' then w #>> '{}' else w->>'q' end, '')), 40);
        if cs_norm(q) <> '' then
          select jsonb_build_object('pid', p.id, 'name', p.name, 'ok', true) into hit from people p
            where not coalesce(p.blocked, false)
              and (cs_norm(p.name) = cs_norm(q) or cs_norm(coalesce(p.name_en, '')) = cs_norm(q)
                   or exists (select 1 from unnest(coalesce(p.aliases, '{}'::text[])) a where cs_norm(a) = cs_norm(q)))
            order by p.pop desc nulls last limit 1;
        end if;
      end if;
      if coalesce(q, '') = '' and hit is null then continue; end if;
      arr := arr || jsonb_build_array(coalesce(hit, jsonb_build_object('ok', false)) || jsonb_build_object('q', coalesce(nullif(q, ''), hit->>'name')));
    end loop;
    out := out || jsonb_build_object('actors', arr);
  end if;
  return out;
end;
$function$;
revoke execute on function public._taste_card_norm(jsonb) from public, anon, authenticated;
grant execute on function public._taste_card_norm(jsonb) to service_role;

-- 3. 하루 상한(내부): 스위치 확인 후 경로별 지난 하루 횟수가 p_max 미만이면 기록
create or replace function public._taste_tick(p_uid uuid, p_via text, p_max int)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if p_uid is null or not exists (select 1 from profiles where id = p_uid) then raise exception '로그인이 필요해요'; end if;
  if not public._taste_on('taste_import', p_uid) then raise exception '아직 준비 중인 기능이에요'; end if;
  if (select count(*) from taste_import_log where user_id = p_uid and via = p_via and at > now() - interval '1 day') >= p_max then
    raise exception '오늘은 더 할 수 없어요. 내일 다시 해 주세요';
  end if;
  insert into taste_import_log(user_id, via) values (p_uid, p_via);
  return true;
end;
$function$;
revoke execute on function public._taste_tick(uuid, text, int) from public, anon, authenticated;

-- Edge Function taste가 해석 전에 부름(서비스 롤만): 붙여 넣기 하루 10번
create or replace function public.taste_import_tick(p_uid uuid)
returns boolean
language sql
security definer
set search_path to 'public'
as $function$ select public._taste_tick(p_uid, 'paste', 10) $function$;
revoke execute on function public.taste_import_tick(uuid) from public, anon, authenticated;
grant execute on function public.taste_import_tick(uuid) to service_role;

-- 4. 화면: 빠진 작품이나 배우를 더할 때 미리 연결해 보기(저장하지 않음). 한 번에 이름 5개까지, 하루 30번
create or replace function public.taste_card_preview(p_card jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare u uuid := me(); nw int; na int;
begin
  nw := case when jsonb_typeof(p_card->'works') = 'array' then jsonb_array_length(p_card->'works') else 0 end;
  na := case when jsonb_typeof(p_card->'actors') = 'array' then jsonb_array_length(p_card->'actors') else 0 end;
  if nw + na > 5 then raise exception '한 번에 5개까지 찾을 수 있어요'; end if;
  perform public._taste_tick(u, 'preview', 30);
  return public._taste_card_norm(p_card);
end;
$function$;
revoke execute on function public.taste_card_preview(jsonb) from public, anon;
grant execute on function public.taste_card_preview(jsonb) to authenticated;

-- 5. 저장: 유저가 칩으로 확인한 카드. 이전에 확인한 카드는 prev에 한 판 남김
--    작품은 {tid}(판) 또는 {key}(원작 사전) 객체, 배우는 {pid} 객체만(확인 화면이 보낸 것). 글자 이름은 받지 않음(다시 찾다가 조용히 빠지지 않게)
--    id로 찾지 못하면(판이 닫혀 숨겨졌거나 배우가 차단됨) 오류로 알림. 바뀐 것이 없으면 다시 계산하지 않음
--    p_via mcp는 확인 대기(wait) 줄이 있어야 하고, 출처(via, agent_id)는 서버가 그 줄에서 정함
create or replace function public.taste_import_save(p_card jsonb, p_via text default 'paste')
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  u uuid := me(); n jsonb; d jsonb; ag bigint; v_via text := 'paste';
  w jsonb; hit jsonb; ws jsonb := '[]'::jsonb; az jsonb := '[]'::jsonb;
  cur record;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_card is null or jsonb_typeof(p_card) <> 'object' then raise exception '취향 카드 형식이 올바르지 않아요'; end if;
  perform public._taste_tick(u, 'save', 10);   -- 로그인, 스위치(taste_import), 하루 상한(빼기와 합쳐 10번)

  -- 작품: id 객체만
  if p_card ? 'works' and jsonb_typeof(p_card->'works') not in ('array', 'null') then raise exception '취향 카드 형식이 올바르지 않아요(works)'; end if;
  if jsonb_typeof(p_card->'works') = 'array' then
    if jsonb_array_length(p_card->'works') > 5 then raise exception '작품은 5개까지 담을 수 있어요'; end if;
    for w in select x from jsonb_array_elements(p_card->'works') x loop
      hit := null;
      if jsonb_typeof(w) = 'object' and coalesce(w->>'tid', '') <> '' then
        select jsonb_build_object('tid', t.id, 'title', t.title) into hit
          from topics t where t.id::text = w->>'tid' and coalesce(t.opens_at, now()) <= now();
      elsif jsonb_typeof(w) = 'object' and coalesce(w->>'key', '') <> '' then
        select jsonb_build_object('key', iw.key, 'title', iw.title) into hit from ip_work iw where iw.key = w->>'key';
      else
        raise exception '작품은 확인 화면에서 고른 것만 저장할 수 있어요';
      end if;
      if hit is null then raise exception '찾을 수 없는 작품이 있어요: %. 그 칩을 빼고 다시 저장해 주세요', left(coalesce(w->>'title', w->>'tid', w->>'key'), 40); end if;
      if not ws @> jsonb_build_array(hit) then ws := ws || jsonb_build_array(hit); end if;
    end loop;
  end if;

  -- 배우: {pid} 객체만
  if p_card ? 'actors' and jsonb_typeof(p_card->'actors') not in ('array', 'null') then raise exception '취향 카드 형식이 올바르지 않아요(actors)'; end if;
  if jsonb_typeof(p_card->'actors') = 'array' then
    if jsonb_array_length(p_card->'actors') > 5 then raise exception '배우는 5명까지 담을 수 있어요'; end if;
    for w in select x from jsonb_array_elements(p_card->'actors') x loop
      hit := null;
      if jsonb_typeof(w) = 'object' and (w->>'pid') ~ '^\d{1,12}$' then
        select jsonb_build_object('pid', p.id, 'name', p.name) into hit from people p where p.id = (w->>'pid')::bigint and not coalesce(p.blocked, false);
      else
        raise exception '배우는 확인 화면에서 고른 것만 저장할 수 있어요';
      end if;
      if hit is null then raise exception '찾을 수 없는 배우가 있어요: %. 그 칩을 빼고 다시 저장해 주세요', left(coalesce(w->>'name', w->>'pid'), 40); end if;
      if not az @> jsonb_build_array(hit) then az := az || jsonb_build_array(hit); end if;
    end loop;
  end if;

  -- 나머지 항목(축, 장르, 나라, 못 참는 것)은 정해진 값만. 작품, 배우는 위에서 다뤘으므로 연결 작업을 다시 하지 않음
  n := public._taste_card_norm(p_card - 'summary' - 'works' - 'actors');
  d := (n - 'genres' - 'regions' - 'avoid')
    || jsonb_build_object('works', ws, 'actors', az,
      'genres', coalesce(n->'genres', '[]'), 'regions', coalesce(n->'regions', '[]'), 'avoid', coalesce(n->'avoid', '[]'));
  if d = jsonb_build_object('works', '[]'::jsonb, 'actors', '[]'::jsonb, 'genres', '[]'::jsonb, 'regions', '[]'::jsonb, 'avoid', '[]'::jsonb) then
    raise exception '저장할 항목이 없어요';
  end if;
  if p_via = 'mcp' then
    select pending_agent into ag from user_taste_src where user_id = u and src = 'ai_import' and pending_state = 'wait' for update;
    if not found then raise exception '확인할 AI 취향 카드가 없어요'; end if;
    v_via := 'mcp';
  end if;

  -- 지금 보이는 카드와 같으면 다시 쓰거나 다시 계산하지 않음(대기 카드만 확인 처리)
  select s.data, s.status, s.via, s.agent_id into cur from user_taste_src s where s.user_id = u and s.src = 'ai_import';
  if found and cur.status = 'ok' and cur.data = d and cur.via is not distinct from v_via and cur.agent_id is not distinct from ag then
    if v_via = 'mcp' then
      update user_taste_src set pending_state = 'done' where user_id = u and src = 'ai_import' and pending_state = 'wait';
    end if;
    return public.my_user_taste();
  end if;

  insert into user_taste_src as s (user_id, src, data, status, via, agent_id, at)
    values (u, 'ai_import', d, 'ok', v_via, ag, now())
  on conflict (user_id, src) do update set
    prev = case when s.data is not null then jsonb_build_object('data', s.data, 'status', s.status, 'via', s.via, 'agent_id', s.agent_id, 'at', s.at) else s.prev end,
    prev_at = case when s.data is not null then now() else s.prev_at end,
    data = excluded.data, status = 'ok', via = excluded.via, agent_id = excluded.agent_id, at = now(),
    pending_state = case when v_via = 'mcp' then 'done' else s.pending_state end;
  -- 다시 계산 표시만 하고 계산은 my_user_taste가(계산이 실패해도 저장은 남음)
  insert into user_taste(user_id, dirty_at) values (u, clock_timestamp())
    on conflict (user_id) do update set dirty_at = clock_timestamp();
  return public.my_user_taste();
end;
$function$;
revoke execute on function public.taste_import_save(jsonb, text) from public, anon;
grant execute on function public.taste_import_save(jsonb, text) to authenticated;

-- 6. 가져온 취향 빼기(지우지 않고 숨김, 계산에서 빠짐)와 AI가 보낸 카드 넘기기
--    빼기는 저장과 같은 하루 상한, 이미 빠져 있으면 다시 계산하지 않음
create or replace function public.taste_import_hide()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare u uuid := me();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  perform public._taste_tick(u, 'save', 10);   -- 로그인, 스위치, 하루 상한
  update user_taste_src set status = 'hidden' where user_id = u and src = 'ai_import' and status <> 'hidden' and data is not null;
  if not found then return public.my_user_taste(); end if;
  insert into user_taste(user_id, dirty_at) values (u, clock_timestamp())
    on conflict (user_id) do update set dirty_at = clock_timestamp();
  return public.my_user_taste();
end;
$function$;
revoke execute on function public.taste_import_hide() from public, anon;
grant execute on function public.taste_import_hide() to authenticated;

-- 넘기기: 계산에 쓰이지 않으므로 다시 계산 없음. 로그인과 스위치만 확인
create or replace function public.taste_pending_dismiss()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare u uuid := me();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not public._taste_on('taste_import', u) then raise exception '아직 준비 중인 기능이에요'; end if;
  update user_taste_src set pending_state = 'dismissed' where user_id = u and src = 'ai_import' and pending_state = 'wait';
  return public.my_user_taste();
end;
$function$;
revoke execute on function public.taste_pending_dismiss() from public, anon;
grant execute on function public.taste_pending_dismiss() to authenticated;

-- 7. MCP submit_taste_card(권한 write:taste는 Edge Function mcp가 확인): 확인 대기로만 저장
create or replace function public.mcp_taste_card(aid bigint, p_card jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare o uuid; n jsonb; ok_w jsonb; ok_a jsonb; miss jsonb;
begin
  select owner into o from agents where id = aid and revoked_at is null;
  if o is null then raise exception '연결이 끊긴 AI예요'; end if;
  if not public._taste_on('taste_import', o) then raise exception '캐스트버스 취향 가져오기는 아직 준비 중이에요'; end if;
  -- 하루 상한을 연결 작업(작품 찾기, 배우 이름 맞추기)보다 먼저 봄. 상한을 넘긴 AI는 비싼 작업 없이 거절
  perform public._taste_tick(o, 'mcp', 10);
  n := public._taste_card_norm(p_card) - 'summary';
  if n = '{}'::jsonb then raise exception '보낼 항목이 없어요'; end if;
  ok_w := (select coalesce(jsonb_agg(x->>'title'), '[]') from jsonb_array_elements(coalesce(n->'works', '[]')) x where (x->>'ok')::boolean);
  ok_a := (select coalesce(jsonb_agg(x->>'name'), '[]') from jsonb_array_elements(coalesce(n->'actors', '[]')) x where (x->>'ok')::boolean);
  miss := (select coalesce(jsonb_agg(x->>'q'), '[]') from (select x from jsonb_array_elements(coalesce(n->'works', '[]')) x union all select x from jsonb_array_elements(coalesce(n->'actors', '[]')) x) z where not (x->>'ok')::boolean);
  -- 연결된 작품, 배우도 없고 다른 항목도 비었으면 확인 대기로 두지 않음(유저가 저장할 수 없는 빈 카드)
  if jsonb_array_length(ok_w) = 0 and jsonb_array_length(ok_a) = 0
     and not exists (select 1 from jsonb_each(n - 'works' - 'actors') e where e.value not in ('[]'::jsonb, 'null'::jsonb)) then
    return jsonb_build_object('ok', false, 'status', 'nothing_linked', 'note', '캐스트버스에서 찾은 항목이 없어 저장하지 않았어요. 한국어 제목이나 이름으로 다시 보내 주세요', 'not_found', miss);
  end if;
  insert into user_taste_src as s (user_id, src, pending, pending_agent, pending_at, pending_state)
    values (o, 'ai_import', n, aid, now(), 'wait')
  on conflict (user_id, src) do update set
    -- 확인 대기였던 이전 카드는 덮어쓰지 않고 pending_prev에 한 판 남김
    pending_prev = case when s.pending is not null
      then jsonb_build_object('card', s.pending, 'agent', s.pending_agent, 'at', s.pending_at, 'state', s.pending_state) else s.pending_prev end,
    pending = excluded.pending, pending_agent = aid, pending_at = now(), pending_state = 'wait';
  return jsonb_build_object('ok', true, 'status', 'pending',
    'note', '취향 카드를 받았어요. 주인이 캐스트버스 나 탭에서 "이렇게 이해했어요"를 확인하면 반영돼요. 주인에게 확인해 달라고 알려 주세요',
    'url', 'https://castverse.app/#me', 'linked_works', ok_w, 'linked_actors', ok_a, 'not_found', miss);
end;
$function$;
revoke execute on function public.mcp_taste_card(bigint, jsonb) from public, anon, authenticated;
grant execute on function public.mcp_taste_card(bigint, jsonb) to service_role;

-- 8. 연결 동의에서 새 권한 write:taste를 받을 수 있게(지금 서버 정의 기준, ok 목록에 한 개 더함)
CREATE OR REPLACE FUNCTION public.agent_authorize(cid text, ruri text, p_scopes text[], challenge text, aid bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := me(); c agent_clients; code text; ok text[] := array['read:public','read:me','ai:pick','ai:predict','ai:report','ai:debate','ai:vote','ai:note','write:taste'];
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  select * into c from agent_clients where client_id = cid; if c.client_id is null then raise exception '알 수 없는 앱이에요'; end if;
  if not (ruri = any(c.redirect_uris)) then raise exception '돌아갈 주소가 등록된 주소와 달라요'; end if;
  if not exists(select 1 from agents where id = aid and owner = u and revoked_at is null and provider <> 'house') then raise exception '내 에이전트가 아니에요'; end if;
  if coalesce(challenge,'') = '' then raise exception 'PKCE가 필요해요'; end if;
  code := _tok();
  insert into agent_codes(hash, client_id, agent_id, scopes, challenge, redirect_uri, expires_at)
  values (_h(code), cid, aid, coalesce((select array_agg(s) from unnest(p_scopes) s where s = any(ok)), array['read:public','read:me']), challenge, ruri, now() + interval '10 minutes');
  return code;
end $function$;
