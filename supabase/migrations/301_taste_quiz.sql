-- 301 (12/12 밤 작업, 이슈 #32 2단계, 설계 프로젝트 문서 dreamcasting/taste-profiling-2026-12-09.md 2-1): 30초 취향 질문
-- 등급 C 기술(새 함수 4개, 기존 taste_flags에 항목 하나 더함). 표 구조는 바꾸지 않음(user_taste_src.src 'quiz'는 255에서 이미 허용)
-- 질문 6개(머릿속에 사는 배우, 인생 작품 3편, 원작파/연기파, 스타/신인, 금요일 밤 분위기, 못 참는 것) + 빠른 대결 5판
--   대결은 배역 유형 축(W/C, L/D, M/P, G/A)이 서로 다른 두 배우(film_type 3편 이상)를 붙여, 고른 쪽의 필모 축 점수로 유저 축을 추정(서버가 계산, 화면 값은 믿지 않음)
-- 저장은 user_taste_src(src quiz)에 정해진 항목만, 다시 하면 이전 답은 prev에 한 판 남김. 계산은 255 taste_recompute(처음 입력은 표 5개 무게)
-- 안전장치: 스위치 app_config taste_quiz(꺼짐, 운영자는 늘 켜짐). 하루 10번 상한(advisory lock으로 줄 세움). 삭제 없음
-- 무인 적용을 위해 drop 문장 없음. 되돌리기는 down/301_taste_quiz.down.sql

insert into public.app_config(k, v) values ('taste_quiz', '{"on": false}'::jsonb) on conflict (k) do nothing;

-- 화면이 기능을 보일지 정함: quiz 항목을 더함(나머지는 255와 같음)
create or replace function public.taste_flags()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  select jsonb_build_object(
    'taste', public._taste_on('user_taste', auth.uid()),
    'import', public._taste_on('taste_import', auth.uid()),
    'quiz', public._taste_on('taste_quiz', auth.uid()),
    'admin', coalesce((select p.is_admin from profiles p where p.id = auth.uid()), false))
$function$;
grant execute on function public.taste_flags() to anon, authenticated;

-- 배우 필모 축 평균(배역 유형이 3편 이상 붙은 배우만, _taste_vote_sig와 같은 방식)
create or replace function public._taste_ft_axes(p_pids bigint[])
returns table(person_id bigint, wc real, ld real, mp real, ga real)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select f.person_id,
    avg(case substr(f.code, 1, 1) when 'W' then 1 else -1 end)::real,
    avg(case substr(f.code, 2, 1) when 'L' then 1 else -1 end)::real,
    avg(case substr(f.code, 3, 1) when 'M' then 1 else -1 end)::real,
    avg(case substr(f.code, 4, 1) when 'G' then 1 else -1 end)::real
  from film_type f
  where f.code ~ '^[WC][LD][MP][GA]$' and (p_pids is null or f.person_id = any(p_pids))
  group by f.person_id having count(*) >= 3
$function$;
revoke execute on function public._taste_ft_axes(bigint[]) from public, anon, authenticated;

-- 질문 화면 재료: 배우 사진 18명(1번 질문)과 빠른 대결 5판. 게스트도 볼 수 있음(공개 사실 T0: 이름과 사진만, 순위나 수치 없음)
-- 사진은 tmdb_cache p:이름(화면 대부분이 쓰는 값). 막힌 배우, 세상을 떠난 배우, 합쳐진 줄, 사진 없는 배우는 뺌
create or replace function public.taste_quiz_deck()
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $function$
declare
  grid jsonb;
  duels jsonb := '[]'::jsonb;
  used bigint[] := '{}';
  axs text[] := array['wc', 'ld', 'mp', 'ga'];
  ax text;
  i int;
  a jsonb; b jsonb;
begin
  if not public._taste_on('taste_quiz', auth.uid()) then return jsonb_build_object('off', true); end if;
  select coalesce(jsonb_agg(jsonb_build_object('pid', g.id, 'name', g.name, 'u', g.url)), '[]'::jsonb) into grid
    from (select z.* from (select p.id, p.name, c.url
            from people p join tmdb_cache c on c.k = 'p:' || p.name and c.url is not null
           where not coalesce(p.blocked, false) and p.died is null and p.merged_into is null and coalesce(p.acted, false)
           order by coalesce(p.fans, 0) desc, coalesce(p.pop, 0) desc nulls last
           limit 40) z order by random() limit 18) g;
  -- 대결: 축마다 한 판(4판) + 무작위 축 한 판. 같은 배우는 한 번만
  for i in 1..5 loop
    ax := case when i <= 4 then axs[i] else axs[1 + floor(random() * 4)::int] end;
    a := null; b := null;
    select jsonb_build_object('pid', p.id, 'name', p.name, 'u', c.url) into a
      from public._taste_ft_axes(null) f join people p on p.id = f.person_id
      join tmdb_cache c on c.k = 'p:' || p.name and c.url is not null
     where not coalesce(p.blocked, false) and p.died is null and p.merged_into is null and not (p.id = any(used))
       and (case ax when 'wc' then f.wc when 'ld' then f.ld when 'mp' then f.mp else f.ga end) >= 0.5
     order by random() limit 1;
    if a is null then continue; end if;
    select jsonb_build_object('pid', p.id, 'name', p.name, 'u', c.url) into b
      from public._taste_ft_axes(null) f join people p on p.id = f.person_id
      join tmdb_cache c on c.k = 'p:' || p.name and c.url is not null
     where not coalesce(p.blocked, false) and p.died is null and p.merged_into is null and not (p.id = any(used))
       and p.id <> (a->>'pid')::bigint
       and (case ax when 'wc' then f.wc when 'ld' then f.ld when 'mp' then f.mp else f.ga end) <= -0.5
       and coalesce(p.gender, 0) = coalesce((select q.gender from people q where q.id = (a->>'pid')::bigint), 0)
     order by random() limit 1;
    if b is null then continue; end if;
    used := used || (a->>'pid')::bigint || (b->>'pid')::bigint;
    -- 왼쪽, 오른쪽 자리는 무작위(늘 같은 쪽이 같은 결이 되지 않게)
    if random() < 0.5 then duels := duels || jsonb_build_array(jsonb_build_object('ax', ax, 'a', a, 'b', b));
    else duels := duels || jsonb_build_array(jsonb_build_object('ax', ax, 'a', b, 'b', a)); end if;
  end loop;
  return jsonb_build_object('grid', grid, 'duels', duels);
end;
$function$;
revoke execute on function public.taste_quiz_deck() from public;
grant execute on function public.taste_quiz_deck() to anon, authenticated;

-- 저장: 정해진 항목만 읽음. 모든 항목은 건너뛸 수 있음(비어 있으면 저장하지 않음)
-- p: {actor: pid, works: [{tid}|{key}] 3개까지, orig: 1|-1, star: 1|-1, mood: thriller|romcom|sitcom|human,
--     avoid: bad_acting|gore|makjang|none, duels: [{a, b, pick, ax}] 5개까지}
create or replace function public.taste_quiz_save(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  u uuid := me();
  d jsonb := '{}'::jsonb;
  az jsonb := '[]'::jsonb; ws jsonb := '[]'::jsonb; hit jsonb; w jsonb;
  x jsonb; pa bigint; pb bigint; pk bigint;
  fa record; fb record;
  s_wc real := 0; s_ld real := 0; s_mp real := 0; s_ga real := 0; nd int := 0;
  n_wc int := 0; n_ld int := 0; n_mp int := 0; n_ga int := 0; dw real; dl real; dm real; dg real; dd real; ch text;
  cur record;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인이 필요해요'; end if;
  if not public._taste_on('taste_quiz', u) then raise exception '아직 준비 중인 기능이에요'; end if;
  if p is null or jsonb_typeof(p) <> 'object' then raise exception '답 형식이 올바르지 않아요'; end if;
  perform pg_advisory_xact_lock(hashtext('taste_tick'), hashtext(u::text || ':quiz'));
  if (select count(*) from taste_import_log where user_id = u and via = 'quiz' and at > now() - interval '1 day') >= 10 then
    raise exception '오늘은 더 할 수 없어요. 내일 다시 해 주세요';
  end if;
  insert into taste_import_log(user_id, via) values (u, 'quiz');

  -- 1. 머릿속에 사는 배우 한 명
  if (p->>'actor') ~ '^\d{1,12}$' then
    select jsonb_build_object('pid', q.id, 'name', q.name) into hit from people q
     where q.id = (p->>'actor')::bigint and not coalesce(q.blocked, false) and q.merged_into is null;
    if hit is not null then az := jsonb_build_array(hit); end if;
  end if;
  -- 2. 인생 작품 3편(열린 판 또는 원작 사전에 있는 작품만)
  if jsonb_typeof(p->'works') = 'array' then
    if jsonb_array_length(p->'works') > 3 then raise exception '작품은 3편까지 담을 수 있어요'; end if;
    for w in select e from jsonb_array_elements(p->'works') e loop
      hit := null;
      if jsonb_typeof(w) = 'object' and coalesce(w->>'tid', '') <> '' then
        select jsonb_build_object('tid', t.id, 'title', t.title) into hit
          from topics t where t.id::text = w->>'tid' and coalesce(t.opens_at, now()) <= now();
      elsif jsonb_typeof(w) = 'object' and coalesce(w->>'key', '') <> '' then
        select jsonb_build_object('key', iw.key, 'title', iw.title) into hit from ip_work iw where iw.key = w->>'key';
      end if;
      if hit is not null and not ws @> jsonb_build_array(hit) then ws := ws || jsonb_build_array(hit); end if;
    end loop;
  end if;
  -- 3, 4. 원작파/연기파, 스타/신인
  if p->>'orig' in ('1', '-1') then d := d || jsonb_build_object('orig', (p->>'orig')::int); end if;
  if p->>'star' in ('1', '-1') then d := d || jsonb_build_object('star', (p->>'star')::int); end if;
  -- 5. 금요일 밤 11시 분위기 → 취향 장르(255 _taste_genre의 12개 안에서)
  d := d || jsonb_build_object('genres', case p->>'mood'
    when 'thriller' then '["스릴러"]'::jsonb when 'romcom' then '["로맨스", "코미디"]'::jsonb
    when 'sitcom' then '["코미디"]'::jsonb when 'human' then '["드라마", "가족"]'::jsonb else '[]'::jsonb end);
  -- 6. 못 참는 것(none은 빈 목록)
  d := d || jsonb_build_object('avoid', case when p->>'avoid' in ('bad_acting', 'gore', 'makjang') then jsonb_build_array(p->>'avoid') else '[]'::jsonb end);
  if p->>'avoid' = 'none' then d := d || jsonb_build_object('avoid_none', true); end if;
  -- 빠른 대결: 판마다 고른 배우와 안 고른 배우의 필모 축 차이(절반) 중 가장 큰 축 하나를 더해 축마다 평균(-1~1)
  if jsonb_typeof(p->'duels') = 'array' then
    if jsonb_array_length(p->'duels') > 5 then raise exception '대결은 5판까지예요'; end if;
    for x in select e from jsonb_array_elements(p->'duels') e loop
      if not ((x->>'a') ~ '^\d{1,12}$' and (x->>'b') ~ '^\d{1,12}$' and (x->>'pick') ~ '^\d{1,12}$') then continue; end if;
      pa := (x->>'a')::bigint; pb := (x->>'b')::bigint; pk := (x->>'pick')::bigint;
      if pa = pb or pk not in (pa, pb) then continue; end if;
      select * into fa from public._taste_ft_axes(array[pk]);
      select * into fb from public._taste_ft_axes(array[case when pk = pa then pb else pa end]);
      if fa.person_id is null or fb.person_id is null then continue; end if;
      dw := (fa.wc - fb.wc) / 2; dl := (fa.ld - fb.ld) / 2; dm := (fa.mp - fb.mp) / 2; dg := (fa.ga - fb.ga) / 2;
      -- 덱이 노린 축(두 배우 부호가 반대이고 둘 다 0.5 이상)을 먼저 봄. 화면이 보낸 ax는 그 조건을 서버가 다시 확인할 때만 앞세움. 그런 축이 없을 때만 차이가 가장 큰 축
      select z.k, z.v into ch, dd from (values
          ('wc', dw, fa.wc * fb.wc < 0 and abs(fa.wc) >= 0.5 and abs(fb.wc) >= 0.5),
          ('ld', dl, fa.ld * fb.ld < 0 and abs(fa.ld) >= 0.5 and abs(fb.ld) >= 0.5),
          ('mp', dm, fa.mp * fb.mp < 0 and abs(fa.mp) >= 0.5 and abs(fb.mp) >= 0.5),
          ('ga', dg, fa.ga * fb.ga < 0 and abs(fa.ga) >= 0.5 and abs(fb.ga) >= 0.5)) z(k, v, aim)
        order by z.aim desc, coalesce(z.aim and z.k = x->>'ax', false) desc, abs(z.v) desc limit 1;
      if abs(dd) < 0.25 then continue; end if;
      if ch = 'wc' then s_wc := s_wc + dd; n_wc := n_wc + 1;
      elsif ch = 'ld' then s_ld := s_ld + dd; n_ld := n_ld + 1;
      elsif ch = 'mp' then s_mp := s_mp + dd; n_mp := n_mp + 1;
      else s_ga := s_ga + dd; n_ga := n_ga + 1; end if;
      nd := nd + 1;
    end loop;
    if n_wc > 0 then d := d || jsonb_build_object('wc', round((s_wc / n_wc)::numeric, 3)); end if;
    if n_ld > 0 then d := d || jsonb_build_object('ld', round((s_ld / n_ld)::numeric, 3)); end if;
    if n_mp > 0 then d := d || jsonb_build_object('mp', round((s_mp / n_mp)::numeric, 3)); end if;
    if n_ga > 0 then d := d || jsonb_build_object('ga', round((s_ga / n_ga)::numeric, 3)); end if;
    if nd > 0 then d := d || jsonb_build_object('duels_n', nd); end if;
  end if;
  d := d || jsonb_build_object('actors', az, 'works', ws, 'regions', '[]'::jsonb);
  if d - 'regions' = jsonb_build_object('actors', '[]'::jsonb, 'works', '[]'::jsonb, 'genres', '[]'::jsonb, 'avoid', '[]'::jsonb) then
    raise exception '저장할 답이 없어요';
  end if;
  select s.data, s.status into cur from user_taste_src s where s.user_id = u and s.src = 'quiz';
  if found and cur.status = 'ok' and cur.data = d then return public.my_user_taste(); end if;
  insert into user_taste_src as s (user_id, src, data, status, via, at)
    values (u, 'quiz', d, 'ok', case when p->>'via' = 'guest' then 'guest' else 'app' end, now())
  on conflict (user_id, src) do update set
    prev = case when s.data is not null then jsonb_build_object('data', s.data, 'status', s.status, 'via', s.via, 'at', s.at) else s.prev end,
    prev_at = case when s.data is not null then now() else s.prev_at end,
    data = excluded.data, status = 'ok', via = excluded.via, at = now();
  insert into user_taste(user_id, dirty_at) values (u, clock_timestamp())
    on conflict (user_id) do update set dirty_at = clock_timestamp();
  return public.my_user_taste();
end;
$function$;
revoke execute on function public.taste_quiz_save(jsonb) from public, anon;
grant execute on function public.taste_quiz_save(jsonb) to authenticated;

-- 유저가 저장한 quiz 답 빼기(지우지 않고 숨김, 다시 답하면 되살아남). 스위치와 상관없이 언제나 뺄 수 있음
create or replace function public.taste_quiz_hide()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare u uuid := me();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  update user_taste_src set status = 'hidden' where user_id = u and src = 'quiz' and status = 'ok';
  if found then
    insert into user_taste(user_id, dirty_at) values (u, clock_timestamp())
      on conflict (user_id) do update set dirty_at = clock_timestamp();
  end if;
  return public.my_user_taste();
end;
$function$;
revoke execute on function public.taste_quiz_hide() from public, anon;
grant execute on function public.taste_quiz_hide() to authenticated;

comment on function public.taste_quiz_save(jsonb) is '30초 취향 질문 저장(#32 2단계). 스위치 taste_quiz, 하루 10번. user_taste_src quiz';
