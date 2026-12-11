-- 255 (12/10, 이슈 #32 1단계, 설계 프로젝트 문서 dreamcasting/taste-profiling-2026-12-09.md): 유저 취향 프로필 user_taste
-- 유저를 배역 유형 16개의 4축(다정/냉정 W/C, 밝음/그늘 L/D, 머리/몸 M/P, 지킨다/쥔다 G/A, 155 film_type, 156 roles.rtype과 같은 축)에 놓음.
--   각 축 -1~1(W, L, M, G 쪽이 +1), 근거 수(n)와 함께. 한 유형으로 바꾸지 않고 축 점수로 두며, code는 카드 표시용 대표 유형
-- 나머지 취향 항목: 원작파/연기파(orig), 스타/신인(star), 장르, 권역, 피하는 것, 최애 배우와 작품
-- 출처별 근거(user_taste_src): quiz(2단계 30초 질문, 아직 없음), ai_import(3단계 AI 취향 가져오기, 256). 실제 표(votes)는 표에서 바로 계산
-- 처음 입력(quiz, ai_import)은 표 5개 무게로 시작하고 표가 늘수록 비중이 줄어듦: 축 = (5 x 처음 입력 + 표 신호 합) / (5 + 표 수)
-- 취향만 다룸: 성격, 건강 같은 민감한 추정은 하지 않고, 배우의 나이나 외모 속성은 쓰지 않음
-- 안전장치: app_config user_taste 스위치(꺼짐)가 켜져야 표 입력 때 다시 계산(운영자 본인 표는 테스트용으로 스위치와 상관없이 계산).
--   기존 추천과 점수 함수는 건드리지 않음(4단계에서 연결)
-- 표 저장 경로는 가볍게: 표 트리거는 user_taste.dirty_at만 찍고, 다시 계산은 읽을 때(my_user_taste)와 taste_recompute_dirty(cron은 켠 뒤에 따로)
-- 서버에 이미 my_taste()와 my_taste(int)(176, 206)가 있어 새 읽기 함수 이름은 my_user_taste. 같은 이름이 있으면 멈춤
-- 무인 적용을 위해 이 파일에는 drop 문장이 없음(정책은 있을 때 건너뜀, 트리거는 create or replace)
-- 12/11 보강(PR #40 재리뷰 보통): 다시 계산 표시는 clock_timestamp()로 찍고, 계산은 시작할 때 읽은 표시(d0)가 그대로일 때만 지움(동시에 들어온 표를 놓치지 않게).
--   계속 실패하는 유저는 fail_n을 올리고 표시 시각을 뒤로 미뤄 줄을 막지 않음. 읽기(my_user_taste)는 계산이 실패해도 지난 값을 돌려줌

do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'my_user_taste') then
    raise exception '255: public.my_user_taste가 이미 있음. 이름 충돌을 먼저 확인할 것';
  end if;
end $$;

insert into app_config(k, v) values ('user_taste', '{"on": false}'::jsonb) on conflict (k) do nothing;

-- 1. 표
create table if not exists public.user_taste (
  user_id uuid primary key references auth.users(id) on delete cascade,
  wc real, ld real, mp real, ga real,                   -- 4축 -1~1, 근거가 없으면 null
  wc_n int not null default 0, ld_n int not null default 0, mp_n int not null default 0, ga_n int not null default 0, -- 축마다 표 근거 수
  code text check (code ~ '^[WC][LD][MP][GA]$'),        -- 대표 유형(네 축이 모두 있을 때만, 카드 표시용)
  orig real, orig_n int not null default 0,             -- +1 원작파(원작 이미지와 가까운 배우), -1 연기파(새 해석도 좋음)
  star real, star_n int not null default 0,             -- +1 검증된 스타, -1 신인
  genres jsonb not null default '{}',                   -- {장르: 비중 0~1}
  regions jsonb not null default '{}',                  -- {kr|intl|jp|cn: 비중 0~1}
  avoid text[] not null default '{}',                   -- bad_acting, gore, makjang
  fav_people bigint[] not null default '{}',            -- 최애(팬 등록) + 가져온 좋아하는 배우
  fav_works jsonb not null default '[]',                -- [{tid|key, title}]
  votes_n int not null default 0,
  prior_w real,                                         -- 처음 입력 비중 5/(5+표 수), 처음 입력이 없으면 null
  evidence jsonb not null default '{}',                 -- {votes:{n}, quiz:{at}, ai_import:{at, via}}
  dirty_at timestamptz,                                 -- 표가 바뀌어 다시 계산할 때(null이면 최신, 실패하면 뒤로 미룸)
  fail_n int not null default 0,                        -- 다시 계산 연속 실패 수(성공하면 0)
  updated_at timestamptz not null default now()
);
create index if not exists user_taste_dirty on public.user_taste (dirty_at) where dirty_at is not null;
alter table public.user_taste enable row level security;
revoke all on public.user_taste from anon, authenticated;
grant select on public.user_taste to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_taste' and policyname = 'user_taste own') then
    create policy "user_taste own" on public.user_taste for select using (user_id = auth.uid());
  end if;
end $$;

-- 출처별 처음 입력(정해진 항목만, 원문은 저장하지 않음). 숨김(status hidden)은 지우지 않고 계산에서만 뺌
-- pending: 외부 AI(MCP submit_taste_card)가 보낸 카드. 유저가 "이렇게 이해했어요" 화면에서 확인해야 data로 옮김
create table if not exists public.user_taste_src (
  user_id uuid not null references auth.users(id) on delete cascade,
  src text not null check (src in ('quiz', 'ai_import')),
  data jsonb,
  status text not null default 'ok' check (status in ('ok', 'hidden')),
  via text,                                             -- paste, mcp
  agent_id bigint,
  at timestamptz,
  pending jsonb,
  pending_agent bigint,
  pending_at timestamptz,
  pending_state text check (pending_state in ('wait', 'done', 'dismissed')),
  prev jsonb,                                           -- 다시 가져오기 전에 확인했던 카드(덮어쓰지 않고 한 판 남김)
  prev_at timestamptz,
  pending_prev jsonb,                                   -- 새 AI 카드가 오기 전 확인 대기였던 카드 {card, agent, at, state}(덮어쓰지 않고 한 판 남김)
  primary key (user_id, src)
);
alter table public.user_taste_src enable row level security;
revoke all on public.user_taste_src from anon, authenticated;
grant select on public.user_taste_src to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'user_taste_src' and policyname = 'user_taste_src own') then
    create policy "user_taste_src own" on public.user_taste_src for select using (user_id = auth.uid());
  end if;
end $$;

-- 배우 인기 기준(스타 상위 20%, 신인 하위 절반)을 하루 한 번만 계산해 둠
create table if not exists public.taste_stat (
  k text primary key,
  v jsonb not null,
  at timestamptz not null default now()
);
alter table public.taste_stat enable row level security;
revoke all on public.taste_stat from anon, authenticated;

-- 2. 스위치: 켜져 있거나 운영자면 true
create or replace function public._taste_on(p_k text, p_uid uuid default null)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce((select (c.v->>'on')::boolean from app_config c where c.k = p_k), false)
    or coalesce((select p.is_admin from profiles p where p.id = coalesce(p_uid, auth.uid())), false)
$function$;
revoke execute on function public._taste_on(text, uuid) from public, anon, authenticated;

-- 화면이 기능을 보일지 정함(app_config는 화면에서 읽지 못함)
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
    'admin', coalesce((select p.is_admin from profiles p where p.id = auth.uid()), false))
$function$;
grant execute on function public.taste_flags() to anon, authenticated;

-- 3. 작품 장르를 취향 장르 12개로(TMDB 영화, 드라마 장르 이름이 섞여 있음)
create or replace function public._taste_genre(g text)
returns text[]
language sql
immutable
as $function$
  select case g
    when '로맨스' then array['로맨스'] when 'Romance' then array['로맨스']
    when '코미디' then array['코미디'] when 'Comedy' then array['코미디']
    when '드라마' then array['드라마'] when 'Drama' then array['드라마'] when 'Soap' then array['드라마']
    when '스릴러' then array['스릴러'] when 'Thriller' then array['스릴러']
    when '범죄' then array['범죄'] when 'Crime' then array['범죄']
    when '미스터리' then array['미스터리'] when 'Mystery' then array['미스터리']
    when '액션' then array['액션'] when '모험' then array['액션'] when 'Action & Adventure' then array['액션'] when '서부' then array['액션'] when 'Action' then array['액션']
    when '판타지' then array['판타지'] when 'Fantasy' then array['판타지']
    when 'SF' then array['SF'] when 'Sci-Fi & Fantasy' then array['SF', '판타지'] when 'Science Fiction' then array['SF']
    when '공포' then array['공포'] when 'Horror' then array['공포']
    when '역사' then array['사극'] when '전쟁' then array['사극'] when 'War & Politics' then array['사극']
    when '가족' then array['가족'] when 'Family' then array['가족'] when 'Kids' then array['가족']
    else array[]::text[] end
$function$;
revoke execute on function public._taste_genre(text) from public, anon, authenticated;

-- 배우 권역을 취향 권역 4개로(people.region: kr, intl, cn, hk, tw)
create or replace function public._taste_region(r text)
returns text
language sql
immutable
as $function$
  select case r when 'kr' then 'kr' when 'intl' then 'intl' when 'jp' then 'jp' when 'cn' then 'cn' when 'hk' then 'cn' when 'tw' then 'cn' else null end
$function$;
revoke execute on function public._taste_region(text) from public, anon, authenticated;

-- 배우 인기 기준(하루 캐시)
create or replace function public._taste_pop_cut()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare r jsonb;
begin
  select v into r from taste_stat where k = 'pop_cut' and at > now() - interval '1 day';
  if r is not null then return r; end if;
  select jsonb_build_object('p50', percentile_cont(0.5) within group (order by pop), 'p80', percentile_cont(0.8) within group (order by pop))
    into r from people where pop is not null and coalesce(acted, true);
  insert into taste_stat(k, v, at) values ('pop_cut', r, now()) on conflict (k) do update set v = excluded.v, at = now();
  return r;
end;
$function$;
revoke execute on function public._taste_pop_cut() from public, anon, authenticated;

-- 4. 표 신호(한 표에 한 줄): 축 4개, 원작파, 스타, 장르, 권역
create or replace function public._taste_vote_sig(p_uid uuid, p50 real, p80 real)
returns table (role_id bigint, wc real, ld real, mp real, ga real, orig real, star real, genres jsonb, region text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with vv as (
    select v.role_id, v.candidate_id, c.person_id, r.rtype, t.work, p.pop, p.region
    from votes v
    join candidates c on c.id = v.candidate_id
    join roles r on r.id = v.role_id
    join topics t on t.id = r.topic_id
    left join people p on p.id = c.person_id
    where v.user_id = p_uid
  ), ft as (
    select f.person_id,
      avg(case substr(f.code, 1, 1) when 'W' then 1 else -1 end) wc,
      avg(case substr(f.code, 2, 1) when 'L' then 1 else -1 end) ld,
      avg(case substr(f.code, 3, 1) when 'M' then 1 else -1 end) mp,
      avg(case substr(f.code, 4, 1) when 'G' then 1 else -1 end) ga
    from film_type f where f.code is not null and f.person_id in (select vv.person_id from vv)
    group by f.person_id having count(*) >= 3
  ), ax as (
    -- 배역 유형 축(+1/-1)과 배우 필모 축 평균을 있는 것끼리 평균
    select vv.*, ft.person_id ft_pid, ft.wc f_wc, ft.ld f_ld, ft.mp f_mp, ft.ga f_ga,
      (case when vv.rtype is null then 0 else 1 end) + (case when ft.person_id is null then 0 else 1 end) w
    from vv left join ft on ft.person_id = vv.person_id
  )
  select ax.role_id,
    case when ax.w = 0 then null else ((case when ax.rtype is null then 0 when substr(ax.rtype, 1, 1) = 'W' then 1 else -1 end) + coalesce(ax.f_wc, 0)) / ax.w end::real,
    case when ax.w = 0 then null else ((case when ax.rtype is null then 0 when substr(ax.rtype, 2, 1) = 'L' then 1 else -1 end) + coalesce(ax.f_ld, 0)) / ax.w end::real,
    case when ax.w = 0 then null else ((case when ax.rtype is null then 0 when substr(ax.rtype, 3, 1) = 'M' then 1 else -1 end) + coalesce(ax.f_mp, 0)) / ax.w end::real,
    case when ax.w = 0 then null else ((case when ax.rtype is null then 0 when substr(ax.rtype, 4, 1) = 'G' then 1 else -1 end) + coalesce(ax.f_ga, 0)) / ax.w end::real,
    -- 원작파: 배역 분석 카드(240)의 원작 이미지와의 거리
    (select (case x->>'orig_gap' when '가까움' then 1 when '보통' then 0 when '새 해석' then -1 end)::real
       from role_card rc, jsonb_array_elements(rc.card->'cands') x
       where rc.role_id = ax.role_id and (x->>'id') = ax.candidate_id::text limit 1),
    -- 스타/신인: 배우 인기(상위 20% 스타, 하위 절반 신인, 그 사이 0)
    (case when ax.pop is null or p50 is null then null when ax.pop >= p80 then 1 when ax.pop <= p50 then -1 else 0 end)::real,
    (select coalesce(jsonb_agg(distinct gg), '[]'::jsonb)
       from jsonb_array_elements_text(case when jsonb_typeof(ax.work->'genres') = 'array' then ax.work->'genres' else '[]'::jsonb end) g0,
         unnest(public._taste_genre(g0)) gg),
    public._taste_region(ax.region)
  from ax
$function$;
revoke execute on function public._taste_vote_sig(uuid, real, real) from public, anon, authenticated;

-- 5. 다시 계산
create or replace function public.taste_recompute(p_uid uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  k constant real := 5;           -- 처음 입력 무게(표 5개)
  pr jsonb := '{}'::jsonb;        -- 출처를 합친 처음 입력
  srcs jsonb := '{}'::jsonb;
  s record;
  ax text;
  axes text[] := array['wc', 'ld', 'mp', 'ga'];
  pv real; vs real; vn int;
  res jsonb := '{}'::jsonb;
  p50 real; p80 real;
  nvotes int;
  tv jsonb;
  g_prior jsonb; g_votes jsonb; g_tot int;
  r_prior jsonb; r_votes jsonb; r_tot int;
  out_g jsonb; out_r jsonb;
  v_code text;
  has_prior boolean := false;
  pc jsonb;
  d0 timestamptz;                 -- 계산을 시작할 때 커밋돼 있던 다시 계산 표시. 끝날 때 이 값 그대로일 때만 지움
begin
  if p_uid is null then return null; end if;
  select t.dirty_at into d0 from user_taste t where t.user_id = p_uid;

  -- 5-1. 처음 입력 합치기(quiz와 ai_import가 모두 있으면 축은 평균, 목록은 합침)
  for s in select src, data, via, at from user_taste_src where user_id = p_uid and status = 'ok' and data is not null loop
    has_prior := true;
    srcs := srcs || jsonb_build_object(s.src, jsonb_build_object('at', s.at, 'via', s.via));
    foreach ax in array axes || array['orig', 'star'] loop
      if jsonb_typeof(s.data->ax) = 'number' then
        pr := jsonb_set(pr, array[ax || '_l'], coalesce(pr->(ax || '_l'), '[]'::jsonb) || to_jsonb((s.data->>ax)::real));
      end if;
    end loop;
    pr := jsonb_set(pr, '{genres}', coalesce(pr->'genres', '[]'::jsonb) || coalesce(s.data->'genres', '[]'::jsonb));
    pr := jsonb_set(pr, '{regions}', coalesce(pr->'regions', '[]'::jsonb) || coalesce(s.data->'regions', '[]'::jsonb));
    pr := jsonb_set(pr, '{avoid}', coalesce(pr->'avoid', '[]'::jsonb) || coalesce(s.data->'avoid', '[]'::jsonb));
    pr := jsonb_set(pr, '{actors}', coalesce(pr->'actors', '[]'::jsonb) || coalesce(s.data->'actors', '[]'::jsonb));
    pr := jsonb_set(pr, '{works}', coalesce(pr->'works', '[]'::jsonb) || coalesce(s.data->'works', '[]'::jsonb));
  end loop;

  pc := public._taste_pop_cut(); p50 := (pc->>'p50')::real; p80 := (pc->>'p80')::real;

  -- 5-2. 표 신호(한 표에 한 줄). 축은 고른 배우의 필모 유형(3편 이상일 때 축마다 평균)과 그 배역의 유형을 같은 무게로
  select coalesce(jsonb_agg(to_jsonb(z)), '[]'::jsonb) into tv from public._taste_vote_sig(p_uid, p50, p80) z;
  nvotes := jsonb_array_length(tv);

  -- 5-3. 축, 원작파, 스타: (5 x 처음 입력 + 표 신호 합) / (5 + 표 수)
  foreach ax in array axes || array['orig', 'star'] loop
    select avg(x::real) into pv from jsonb_array_elements_text(pr->(ax || '_l')) x;
    select coalesce(sum((e->>ax)::real), 0)::real, count(e->>ax)::int into vs, vn from jsonb_array_elements(tv) e;
    res := res || jsonb_build_object(ax,
      case when pv is null and vn = 0 then null
        else round(((case when pv is null then 0 else k * pv end + vs) / ((case when pv is null then 0 else k end) + vn))::numeric, 3) end,
      ax || '_n', vn);
  end loop;

  -- 5-4. 장르, 권역 비중: (5 x 처음 입력 비중 + 그 장르 표 수) / (5 + 장르가 있는 표 수)
  select coalesce(jsonb_object_agg(x, 1.0 / n), '{}'::jsonb) into g_prior
    from (select x, count(*) over () n from (select distinct x from jsonb_array_elements_text(coalesce(pr->'genres', '[]')) x) d) z;
  select count(*) into g_tot from jsonb_array_elements(tv) e where jsonb_array_length(coalesce(e->'genres', '[]')) > 0;
  select coalesce(jsonb_object_agg(gg, n), '{}'::jsonb) into g_votes
    from (select gg, count(*) n from jsonb_array_elements(tv) e, jsonb_array_elements_text(coalesce(e->'genres', '[]')) gg group by gg) z;
  select coalesce(jsonb_object_agg(key, val), '{}'::jsonb) into out_g from (
    select key, round(((case when g_prior = '{}'::jsonb then 0 else k * coalesce((g_prior->>key)::real, 0) end + coalesce((g_votes->>key)::real, 0))
      / nullif((case when g_prior = '{}'::jsonb then 0 else k end) + g_tot, 0))::numeric, 3) val
    from (select jsonb_object_keys(g_prior) key union select jsonb_object_keys(g_votes)) kk
    order by 2 desc nulls last limit 8) z where val is not null and val > 0;

  select coalesce(jsonb_object_agg(x, 1.0 / n), '{}'::jsonb) into r_prior
    from (select x, count(*) over () n from (select distinct x from jsonb_array_elements_text(coalesce(pr->'regions', '[]')) x) d) z;
  select count(*) into r_tot from jsonb_array_elements(tv) e where e->>'region' is not null;
  select coalesce(jsonb_object_agg(rg, n), '{}'::jsonb) into r_votes
    from (select e->>'region' rg, count(*) n from jsonb_array_elements(tv) e where e->>'region' is not null group by 1) z;
  select coalesce(jsonb_object_agg(key, val), '{}'::jsonb) into out_r from (
    select key, round(((case when r_prior = '{}'::jsonb then 0 else k * coalesce((r_prior->>key)::real, 0) end + coalesce((r_votes->>key)::real, 0))
      / nullif((case when r_prior = '{}'::jsonb then 0 else k end) + r_tot, 0))::numeric, 3) val
    from (select jsonb_object_keys(r_prior) key union select jsonb_object_keys(r_votes)) kk) z where val is not null and val > 0;

  v_code := case when (res->>'wc') is null or (res->>'ld') is null or (res->>'mp') is null or (res->>'ga') is null then null
    else (case when (res->>'wc')::real >= 0 then 'W' else 'C' end) || (case when (res->>'ld')::real >= 0 then 'L' else 'D' end)
      || (case when (res->>'mp')::real >= 0 then 'M' else 'P' end) || (case when (res->>'ga')::real >= 0 then 'G' else 'A' end) end;

  insert into user_taste as u (user_id, wc, ld, mp, ga, wc_n, ld_n, mp_n, ga_n, code, orig, orig_n, star, star_n,
    genres, regions, avoid, fav_people, fav_works, votes_n, prior_w, evidence, updated_at)
  values (p_uid,
    (res->>'wc')::real, (res->>'ld')::real, (res->>'mp')::real, (res->>'ga')::real,
    (res->>'wc_n')::int, (res->>'ld_n')::int, (res->>'mp_n')::int, (res->>'ga_n')::int,
    v_code, (res->>'orig')::real, (res->>'orig_n')::int, (res->>'star')::real, (res->>'star_n')::int,
    out_g, out_r,
    coalesce((select array_agg(distinct x) from jsonb_array_elements_text(coalesce(pr->'avoid', '[]')) x), '{}'),
    coalesce((select array_agg(distinct pid) from (
      select f.person_id pid from fan_follows f where f.user_id = p_uid
      union select (a->>'pid')::bigint from jsonb_array_elements(coalesce(pr->'actors', '[]')) a where (a->>'pid') ~ '^\d+$') z where pid is not null), '{}'),
    coalesce((select jsonb_agg(distinct w) from jsonb_array_elements(coalesce(pr->'works', '[]')) w), '[]'),
    nvotes,
    case when has_prior then round((k / (k + nvotes))::numeric, 3) else null end,
    srcs || jsonb_build_object('votes', jsonb_build_object('n', nvotes)),
    now())
  on conflict (user_id) do update set
    wc = excluded.wc, ld = excluded.ld, mp = excluded.mp, ga = excluded.ga,
    wc_n = excluded.wc_n, ld_n = excluded.ld_n, mp_n = excluded.mp_n, ga_n = excluded.ga_n,
    code = excluded.code, orig = excluded.orig, orig_n = excluded.orig_n, star = excluded.star, star_n = excluded.star_n,
    genres = excluded.genres, regions = excluded.regions, avoid = excluded.avoid, fav_people = excluded.fav_people,
    fav_works = excluded.fav_works, votes_n = excluded.votes_n, prior_w = excluded.prior_w, evidence = excluded.evidence,
    dirty_at = case when u.dirty_at is not distinct from d0 then null else u.dirty_at end,
    fail_n = 0,
    updated_at = now();

  return (select to_jsonb(u) - 'user_id' from user_taste u where u.user_id = p_uid);
end;
$function$;
revoke execute on function public.taste_recompute(uuid) from public, anon, authenticated;

-- 다시 계산할 유저 표시(서비스 롤). 스위치를 켠 날 한 번 불러 표가 있는 유저를 모두 표시한 뒤 taste_recompute_dirty를 여러 번
create or replace function public.taste_mark_all()
returns int
language plpgsql
security definer
set search_path to 'public'
as $function$
declare n int;
begin
  insert into user_taste(user_id, dirty_at)
    select distinct v.user_id, clock_timestamp() from votes v join auth.users au on au.id = v.user_id
  on conflict (user_id) do update set dirty_at = clock_timestamp();
  get diagnostics n = row_count;
  return n;
end;
$function$;
revoke execute on function public.taste_mark_all() from public, anon, authenticated;

-- 표시된 유저를 오래된 순으로 lim명만 다시 계산(서비스 롤, 켠 뒤 cron에서). 한 유저 실패는 건너뜀
-- 실패하면 fail_n을 올리고 표시 시각을 뒤로 미룸(1시간 x 2^fail_n, 최대 하루). 미룬 시각이 지나기 전에는 고르지 않으므로 줄을 막지 않음
create or replace function public.taste_recompute_dirty(lim int default 200)
returns int
language plpgsql
security definer
set search_path to 'public'
as $function$
declare u uuid; n int := 0;
begin
  for u in select t.user_id from user_taste t where t.dirty_at is not null and t.dirty_at <= clock_timestamp()
             order by t.dirty_at limit greatest(1, least(lim, 1000)) loop
    begin
      perform public.taste_recompute(u); n := n + 1;
    exception when others then
      raise warning 'taste_recompute 실패 %: %', u, sqlerrm;
      update user_taste set fail_n = fail_n + 1,
        dirty_at = clock_timestamp() + least(interval '1 hour' * power(2, least(fail_n, 5)), interval '1 day')
        where user_id = u;
    end;
  end loop;
  return n;
end;
$function$;
revoke execute on function public.taste_recompute_dirty(int) from public, anon, authenticated;

-- 6. 표가 들어오거나, 바뀌거나, 지워질 때 다시 계산 표시만(스위치가 켜져 있을 때). 표 저장 경로에서는 계산하지 않음
create or replace function public.votes_taste_t()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare u uuid := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
begin
  if u is not null and public._taste_on('user_taste', u) then
    begin
      -- now()는 트랜잭션 시작 시각이라 계산 시작보다 앞설 수 있음. 실제 시각으로 찍음
      insert into user_taste(user_id, dirty_at) values (u, clock_timestamp())
      on conflict (user_id) do update set dirty_at = clock_timestamp();
    exception when others then
      raise warning 'votes_taste 표시 실패 %: %', u, sqlerrm;
    end;
  end if;
  return null;
end;
$function$;
revoke execute on function public.votes_taste_t() from public, anon, authenticated;

create or replace trigger votes_taste after insert or delete or update of candidate_id on public.votes
  for each row execute function public.votes_taste_t();

-- 7. 내 취향 읽기(본인만). 처음이거나, 표가 바뀌었거나, 하루가 지났으면 다시 계산. 스위치가 꺼져 있으면 null
--    계산이 실패하면 fail_n만 올리고 지난 값을 돌려줌(저장 함수가 마지막에 부르므로 저장까지 되돌려지지 않게)
--    서버의 기존 my_taste()와 my_taste(int)(176, 206)와 겹치지 않게 이름이 my_user_taste
create or replace function public.my_user_taste()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare u uuid := me(); t user_taste;
begin
  if not (public._taste_on('user_taste', u) or public._taste_on('taste_import', u)) then return null; end if;
  select * into t from user_taste where user_id = u;
  if t.user_id is null or (t.dirty_at is not null and t.dirty_at <= clock_timestamp()) or t.updated_at < now() - interval '1 day' then
    begin
      perform taste_recompute(u);
    exception when others then
      raise warning 'my_user_taste 다시 계산 실패 %: %', u, sqlerrm;
      update user_taste set fail_n = fail_n + 1 where user_id = u;
    end;
  end if;
  return (select to_jsonb(x) - 'user_id' - 'dirty_at' - 'fail_n' from user_taste x where x.user_id = u)
    || jsonb_build_object('src', coalesce((select jsonb_object_agg(s.src, jsonb_build_object('data', s.data, 'status', s.status, 'via', s.via, 'at', s.at))
         from user_taste_src s where s.user_id = u and s.data is not null), '{}'::jsonb),
       'pending', (select jsonb_build_object('card', s.pending, 'at', s.pending_at, 'agent', (select a.name from agents a where a.id = s.pending_agent))
         from user_taste_src s where s.user_id = u and s.src = 'ai_import' and s.pending_state = 'wait' and s.pending is not null));
end;
$function$;
revoke execute on function public.my_user_taste() from public, anon;
grant execute on function public.my_user_taste() to authenticated;
