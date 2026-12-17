-- 12/16 David: OTT 주간 톱10(한국). 지금은 넷플릭스 공식 국가별 주간 톱10(무료 공개 자료)만.
-- 디즈니플러스, 애플TV+, 훌루는 공식 국가별 자료가 없어 platform 칸만 열어 둠(유료 API 결정 뒤 같은 표에 채움)
create table if not exists public.ott_top10(
  platform text not null,          -- netflix, disney, appletv, hulu
  country text not null default 'KR',
  kind text not null,              -- tv, film
  week date not null,              -- 주 마지막 날
  rank int not null,
  title text not null,
  season text,
  weeks int,
  tkey text,                       -- now_titles나 판과 잇는 TMDB 키(tv:123), 찾으면
  at timestamptz default now(),
  primary key (platform, country, kind, week, rank)
);
alter table public.ott_top10 enable row level security;
create or replace function public.ott_top10_put(p jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into ott_top10(platform,country,kind,week,rank,title,season,weeks,at)
  select x->>'platform', coalesce(x->>'country','KR'), x->>'kind', (x->>'week')::date, (x->>'rank')::int, x->>'title', nullif(x->>'season',''), nullif(x->>'weeks','')::int, now()
  from jsonb_array_elements(p) x
  on conflict (platform,country,kind,week,rank) do update set title=excluded.title, season=excluded.season, weeks=excluded.weeks, at=now();
  get diagnostics n = row_count;
  delete from ott_top10 where week < current_date - 120;
  return n;
end $$;
revoke all on function public.ott_top10_put(jsonb) from public, anon, authenticated;
-- 최신 주 톱10 읽기(화면, MCP용 공개 정보)
create or replace function public.ott_top10_get(p_platform text default 'netflix', p_country text default 'KR')
returns jsonb language sql stable security definer set search_path = public as $$
  with w as (select max(week) w from ott_top10 where platform = p_platform and country = p_country)
  select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'rank',rank,'title',title,'season',season,'weeks',weeks,'week',week) order by kind desc, rank), '[]')
  from ott_top10, w where platform = p_platform and country = p_country and week = w.w
$$;
grant execute on function public.ott_top10_get(text, text) to anon, authenticated;
-- 매주 화요일 한국 시간 오후(넷플릭스는 화요일에 지난주 자료 공개): select cron.schedule('dc-ott10','17 10 * * 2', ...)
