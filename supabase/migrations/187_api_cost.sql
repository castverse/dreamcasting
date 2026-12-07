-- 187 (12/6 David): 외부 API, AI 비용 현황을 관리자 대시보드에서 한눈에. 비용은 "사용량 x 단가"로 SQL에서 계산하고 단가는 관리자가 직접 입력(추측 단가를 코드에 박지 않음)
-- api_usage: 하루, 서비스, 함수별 호출 수와 사용량(입력 토큰, 출력 토큰, 유튜브 할당량 단위, 이미지 수 등). Edge Function이 서비스 키로 api_use를 부름
create table if not exists public.api_usage (
  day date not null default (now() at time zone 'Asia/Seoul')::date,
  svc text not null,          -- gemini, anthropic, youtube, x, fal, tmdb, igdb ...
  fn text not null,           -- 부른 Edge Function 이름
  calls int not null default 0,
  u_in numeric not null default 0,   -- 입력 토큰, 유튜브 할당량 단위, 이미지 수 등 서비스별 주 단위
  u_out numeric not null default 0,  -- 출력 토큰(AI)
  errs int not null default 0,
  primary key (day, svc, fn)
);
alter table public.api_usage enable row level security;

-- 단가표: 서비스별 주 단위(u_in)와 출력 단위(u_out) 100만 개당 달러, 호출 1회당 달러. 관리자가 공식 가격표를 보고 입력
create table if not exists public.api_price (
  svc text primary key,
  label text,
  unit_in text, usd_per_m_in numeric,
  unit_out text, usd_per_m_out numeric,
  usd_per_call numeric,
  free_note text,
  updated_at timestamptz not null default now()
);
alter table public.api_price enable row level security;
insert into public.api_price (svc, label, unit_in, unit_out, free_note) values
  ('gemini', 'Google Gemini', '입력 토큰', '출력 토큰', '무료 등급 한도 안이면 0원. 단가는 Google AI Studio 가격표 기준으로 입력'),
  ('anthropic', 'Anthropic Claude', '입력 토큰', '출력 토큰', 'Gemini 키가 없을 때만 씀'),
  ('youtube', 'YouTube Data API', '할당량 단위', null, '하루 1만 단위 무료(검색 1회 100단위). 넘으면 막힘, 과금 없음'),
  ('x', 'X API', '읽은 글 수', null, '요금제(월정액 또는 사용량)에 맞춰 입력'),
  ('fal', 'fal.ai 이미지', '이미지 수', null, 'AI 포스터 배경. 켜져 있을 때만'),
  ('tmdb', 'TMDB', '호출 수', null, '비상업 무료. 상업 이용 전 라이선스 필요'),
  ('igdb', 'IGDB(Twitch)', '호출 수', null, '무료')
on conflict (svc) do nothing;

-- 고정비(월): Supabase 요금제, 도메인, 애플 개발자 계정 등. 관리자가 입력
create table if not exists public.cost_fixed (
  id bigint generated always as identity primary key,
  item text not null, usd_month numeric not null default 0, note text, active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.cost_fixed enable row level security;

-- 월 예산(서비스별, 'total'은 전체). 이번 달 추정이 예산의 80%를 넘으면 관리자 화면에 경고
create table if not exists public.cost_budget (
  svc text primary key, usd_month numeric not null
);
alter table public.cost_budget enable row level security;

-- 기록(서비스 키 전용)
create or replace function public.api_use(p_svc text, p_fn text, p_calls int default 1, p_in numeric default 0, p_out numeric default 0, p_err int default 0)
returns void language sql security definer set search_path = public as $$
  insert into api_usage (day, svc, fn, calls, u_in, u_out, errs)
  values ((now() at time zone 'Asia/Seoul')::date, left(p_svc, 20), left(p_fn, 30), greatest(p_calls, 0), greatest(p_in, 0), greatest(p_out, 0), greatest(p_err, 0))
  on conflict (day, svc, fn) do update set calls = api_usage.calls + excluded.calls, u_in = api_usage.u_in + excluded.u_in,
    u_out = api_usage.u_out + excluded.u_out, errs = api_usage.errs + excluded.errs
$$;
revoke execute on function public.api_use(text, text, int, numeric, numeric, int) from public, anon, authenticated;

-- 관리자 조회: 최근 days일 일별, 서비스, 함수별 사용량과 비용, 이번 달 합계와 월말 추정, 예산, 고정비, 단가표
create or replace function public.cost_admin(days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d0 date := (now() at time zone 'Asia/Seoul')::date; m0 date := date_trunc('month', d0)::date; dim int := extract(day from (date_trunc('month', d0) + interval '1 month - 1 day'))::int; r jsonb;
begin
  perform op_check();
  with u as (
    select a.*, coalesce(p.usd_per_m_in, 0) * a.u_in / 1e6 + coalesce(p.usd_per_m_out, 0) * a.u_out / 1e6 + coalesce(p.usd_per_call, 0) * a.calls usd,
      (p.usd_per_m_in is null and p.usd_per_m_out is null and p.usd_per_call is null) noprice
    from api_usage a left join api_price p on p.svc = a.svc where a.day > d0 - greatest(1, least(days, 120))
  ), mtd as (select svc, sum(usd) usd, sum(calls) calls, sum(u_in) u_in, sum(u_out) u_out, sum(errs) errs, bool_or(noprice) noprice from u where day >= m0 group by svc)
  select jsonb_build_object(
    'today', d0, 'month', to_char(m0, 'YYYY-MM'), 'day_of_month', extract(day from d0)::int, 'days_in_month', dim,
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'svc', svc, 'usd', round(sum_usd::numeric, 4), 'calls', calls) order by day) from
       (select day, svc, sum(usd) sum_usd, sum(calls) calls from u group by 1, 2) x), '[]'),
    'by_fn', coalesce((select jsonb_agg(jsonb_build_object('svc', svc, 'fn', fn, 'calls', calls, 'u_in', u_in, 'u_out', u_out, 'errs', errs, 'usd', round(usd::numeric, 4)) order by usd desc, calls desc) from
       (select svc, fn, sum(calls) calls, sum(u_in) u_in, sum(u_out) u_out, sum(errs) errs, sum(usd) usd from u where day >= m0 group by 1, 2) y), '[]'),
    'mtd', coalesce((select jsonb_agg(jsonb_build_object('svc', m.svc, 'usd', round(m.usd::numeric, 2), 'calls', m.calls, 'u_in', m.u_in, 'u_out', m.u_out, 'errs', m.errs, 'noprice', m.noprice,
        'forecast', round((m.usd / greatest(extract(day from d0), 1) * dim)::numeric, 2), 'budget', b.usd_month) order by m.usd desc) from mtd m left join cost_budget b on b.svc = m.svc), '[]'),
    'yt_today', (select coalesce(sum(u_in), 0) from api_usage where day = d0 and svc = 'youtube'),
    'fixed', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'item', item, 'usd', usd_month, 'note', note, 'active', active) order by id) from cost_fixed), '[]'),
    'budget', coalesce((select jsonb_object_agg(svc, usd_month) from cost_budget), '{}'),
    'prices', coalesce((select jsonb_agg(to_jsonb(p) order by svc) from api_price p), '[]')) into r;
  return r;
end $$;
revoke execute on function public.cost_admin(int) from anon;

create or replace function public.cost_set(kind text, payload jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform op_check();
  if kind = 'price' then
    update api_price set usd_per_m_in = nullif(payload->>'in', '')::numeric, usd_per_m_out = nullif(payload->>'out', '')::numeric,
      usd_per_call = nullif(payload->>'call', '')::numeric, updated_at = now() where svc = payload->>'svc';
  elsif kind = 'budget' then
    if nullif(payload->>'usd', '') is null then delete from cost_budget where svc = payload->>'svc';
    else insert into cost_budget values (payload->>'svc', (payload->>'usd')::numeric) on conflict (svc) do update set usd_month = excluded.usd_month; end if;
  elsif kind = 'fixed_add' then
    insert into cost_fixed (item, usd_month, note) values (left(payload->>'item', 60), coalesce(nullif(payload->>'usd', '')::numeric, 0), left(payload->>'note', 200));
  elsif kind = 'fixed_off' then
    update cost_fixed set active = not active where id = (payload->>'id')::bigint;
  else raise exception 'kind'; end if;
end $$;
revoke execute on function public.cost_set(text, jsonb) from anon;
