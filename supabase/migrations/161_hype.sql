-- 12/2 화제성 지수(0~100): 위키백과 조회수 하나에 기대던 화제성을 여러 공개 지표의 합으로
-- 배우: 뉴스 언급(최근 7일, Google 뉴스 기사 수) 45%, TMDB 인기도 40%, 위키백과 조회수(7일) 15%
-- 작품: 유튜브 관련 영상 30일 조회수 45%, Trakt 트렌딩 시청자 25%, 넷플릭스 한국 Top 10 순위 30%
-- 각 지표는 그날 비교군 안에서 로그값 백분위(0~100)로 바꾸고, 있는 지표끼리 가중 평균. 하루 한 번(KST) 계산해 hype_day에 저장
-- 촉: 위키 조회수 촉(pv, pvb) 새로 만들기를 멈추고 "7일 뒤 화제성 지수, 누가 더 높을까?"(hx)로 대체. 이미 열린 pv, pvb는 원래 규칙대로 정산
-- 지우는 작업 없이 추가와 함수 수정만

create table if not exists public.hype_day(
  kind text not null check (kind in ('p','w')),   -- p 배우(people.id), w 작품('tv:123', 'movie:456')
  ref text not null,
  day date not null,
  idx numeric(5,1) not null,
  parts jsonb not null default '{}'::jsonb,       -- 지표별 백분위
  raw jsonb not null default '{}'::jsonb,         -- 지표 원값
  primary key(kind, ref, day)
);
create index if not exists hype_day_day_idx on public.hype_day(day, kind);
alter table public.hype_day enable row level security;

create or replace function public.hype_compute(d date default null)
returns int language plpgsql security definer set search_path = public as $$
declare dd date := coalesce(d, (now() at time zone 'Asia/Seoul')::date); n int := 0; m int; wk date;
begin
  -- 배우
  with news as (
    select person_id pid, sum(mx) v from (select person_id, (at at time zone 'Asia/Seoul')::date dy, max(value) mx from signal
      where source = 'google_news' and metric = 'news_mentions_1d' and at > (dd - 7)::timestamp at time zone 'Asia/Seoul' and at <= (dd + 1)::timestamp at time zone 'Asia/Seoul' group by 1, 2) x group by 1
  ), tm as (
    select distinct on (person_id) person_id pid, value v from signal where source = 'tmdb' and metric = 'tmdb_pop' and at > (dd - 3)::timestamp at time zone 'Asia/Seoul' order by person_id, at desc
  ), pv as (
    select p.id pid, v.total v from pv_person_7d v join people p on p.qid = v.qid
  ), allp as (select pid from news union select pid from tm union select pid from pv),
  base as (
    select a.pid, n.v nv, t.v tv, w.v wv from allp a left join news n on n.pid = a.pid left join tm t on t.pid = a.pid left join pv w on w.pid = a.pid
    join people pp on pp.id = a.pid and not coalesce(pp.blocked, false)
  ), pr as (
    select pid, nv, tv, wv,
      case when nv is not null then round((percent_rank() over (partition by (nv is not null) order by ln(1 + nv)) * 100)::numeric, 1) end np,
      case when tv is not null then round((percent_rank() over (partition by (tv is not null) order by ln(1 + tv)) * 100)::numeric, 1) end tp,
      case when wv is not null then round((percent_rank() over (partition by (wv is not null) order by ln(1 + wv)) * 100)::numeric, 1) end wp
    from base
  )
  insert into hype_day(kind, ref, day, idx, parts, raw)
  select 'p', pid::text, dd,
    round((coalesce(np * .45, 0) + coalesce(tp * .40, 0) + coalesce(wp * .15, 0)) / nullif((case when np is not null then .45 else 0 end) + (case when tp is not null then .40 else 0 end) + (case when wp is not null then .15 else 0 end), 0), 1),
    jsonb_strip_nulls(jsonb_build_object('news', np, 'tmdb', tp, 'wiki', wp)),
    jsonb_strip_nulls(jsonb_build_object('news', nv, 'tmdb', round(tv::numeric, 1), 'wiki', wv))
  from pr where coalesce(np, tp, wp) is not null
  on conflict (kind, ref, day) do update set idx = excluded.idx, parts = excluded.parts, raw = excluded.raw;
  get diagnostics m = row_count; n := n + m;

  -- 작품
  select max(week) into wk from nf_top10 where scope = 'KR';
  with yt as (
    select distinct on (key) key, views30 v from yt_signal where at > (dd - 3)::timestamp at time zone 'Asia/Seoul' and views30 > 0 order by key, at desc
  ), tt as (
    select key, max(watchers) v from trakt_trend where list = 'trending' and day > dd - 3 group by key
  ), nf as (
    select nt.key, min(t.rank) r from nf_top10 t join nf_title nt on nt.title = t.title where t.scope = 'KR' and t.week = wk and nt.key is not null group by nt.key
  ), allw as (select key from yt union select key from tt union select key from nf),
  base as (select a.key, y.v yv, t.v tv, f.r fr from allw a left join yt y on y.key = a.key left join tt t on t.key = a.key left join nf f on f.key = a.key where a.key ~ '^(tv|movie):[0-9]+$'),
  pr as (
    select key, yv, tv, fr,
      case when yv is not null then round((percent_rank() over (partition by (yv is not null) order by ln(1 + yv)) * 100)::numeric, 1) end yp,
      case when tv is not null then round((percent_rank() over (partition by (tv is not null) order by ln(1 + tv)) * 100)::numeric, 1) end ttp,
      case when fr is not null then (100 - (fr - 1) * 5)::numeric end fp   -- 1위 100, 10위 55
    from base
  )
  insert into hype_day(kind, ref, day, idx, parts, raw)
  select 'w', key, dd,
    round((coalesce(yp * .45, 0) + coalesce(ttp * .25, 0) + coalesce(fp * .30, 0)) / nullif((case when yp is not null then .45 else 0 end) + (case when ttp is not null then .25 else 0 end) + (case when fp is not null then .30 else 0 end), 0), 1),
    jsonb_strip_nulls(jsonb_build_object('youtube', yp, 'trakt', ttp, 'netflix', fp)),
    jsonb_strip_nulls(jsonb_build_object('youtube', yv, 'trakt', tv, 'netflix_rank', fr))
  from pr where coalesce(yp, ttp, fp) is not null
  on conflict (kind, ref, day) do update set idx = excluded.idx, parts = excluded.parts, raw = excluded.raw;
  get diagnostics m = row_count; n := n + m;
  return n;
end $$;
revoke execute on function public.hype_compute(date) from public, anon, authenticated;

-- 화면용: 배우 이름 또는 작품 키로 오늘(없으면 최근) 지수와 7일 전 대비
create or replace function public.hype_get(names text[] default '{}', keys text[] default '{}')
returns jsonb language sql stable security definer set search_path = public as $$
  with p as (
    select n nm, (select id from people where name = n and not coalesce(blocked, false) order by pop desc nulls last limit 1) pid from unnest(coalesce(names, '{}')) n limit 60
  ), ph as (
    select p.nm, h.idx, h.day, h.parts,
      (select h2.idx from hype_day h2 where h2.kind = 'p' and h2.ref = p.pid::text and h2.day <= h.day - 7 order by h2.day desc limit 1) old
    from p join lateral (select * from hype_day h where h.kind = 'p' and h.ref = p.pid::text order by day desc limit 1) h on true
  ), wh as (
    select k, h.idx, h.day, h.parts,
      (select h2.idx from hype_day h2 where h2.kind = 'w' and h2.ref = k and h2.day <= h.day - 7 order by h2.day desc limit 1) old
    from unnest(coalesce(keys, '{}')) k join lateral (select * from hype_day h where h.kind = 'w' and h.ref = k order by day desc limit 1) h on true
  )
  select jsonb_build_object(
    'p', coalesce((select jsonb_object_agg(nm, jsonb_build_object('i', idx, 'd', case when old is not null then round(idx - old, 1) end, 'day', day, 'parts', parts)) from ph), '{}'::jsonb),
    'w', coalesce((select jsonb_object_agg(k, jsonb_build_object('i', idx, 'd', case when old is not null then round(idx - old, 1) end, 'day', day, 'parts', parts)) from wh), '{}'::jsonb))
$$;

-- 하루 한 번: 지수 계산과 화제성 촉(hx) 만들기. 매시 촉 작업(dc-pm-hourly) 맨 앞에서 부르고, 그날 이미 했으면 바로 끝남
create or replace function public.hype_daily()
returns int language plpgsql security definer set search_path = public as $$
declare dd date := (now() at time zone 'Asia/Seoul')::date; n int := 0; r record; i int := 0;
begin
  if exists(select 1 from hype_day where day = dd limit 1) then return 0; end if;
  n := hype_compute(dd);
  -- 화제성 촉: 팬이 담았거나 판 후보인 배우 중 지수가 비슷한 둘. 열린 hx가 6개 미만일 때만
  if (select count(*) from pm_market where kind = 'hx' and status = 'open') < 6 then
    for r in with c as (
        select h.ref::bigint pid, h.idx, p.name, row_number() over (order by h.idx desc) rn
        from hype_day h join people p on p.id = h.ref::bigint
        where h.kind = 'p' and h.day = dd and h.parts ? 'news' and h.parts ? 'tmdb' and h.idx between 35 and 98
          and (p.id in (select person_id from film_type) or p.id in (select person_id from candidates where in_set and person_id is not null))
      )
      select a.pid pa, b.pid pb, a.name na, b.name nb, a.idx ia, b.idx ib from c a join c b on b.rn = a.rn + 1 and a.rn % 2 = 1
      where a.idx - b.idx <= 4 order by random() limit 4 loop
      exit when i >= 3;
      insert into pm_market(kind, q, la, lb, ref, closes_at, resolve_at)
      values ('hx', '7일 뒤 화제성 지수, 누가 더 높을까?', regexp_replace(r.na, '\s*\(.*\)$', ''), regexp_replace(r.nb, '\s*\(.*\)$', ''),
        jsonb_build_object('key', 'hx:' || dd || ':' || least(r.pa, r.pb) || ':' || greatest(r.pa, r.pb), 'pa', r.pa, 'pb', r.pb, 'day', dd + 7, 'now', jsonb_build_array(r.ia, r.ib)),
        (dd + 2)::timestamp at time zone 'Asia/Seoul', (dd + 8)::timestamp at time zone 'Asia/Seoul')
      on conflict do nothing;
      if found then i := i + 1; end if;
    end loop;
  end if;
  return n;
end $$;
revoke execute on function public.hype_daily() from public, anon, authenticated;

-- 촉 만들기에서 위키 조회수 촉(pv, pvb) 새로 만들기 멈춤(서버 정의를 읽어 그 줄만 바꿈)
do $$ declare s text := pg_get_functiondef('public.pm_generate'::regproc); begin
  s := replace(s, 'exit when i >= 6;', 'exit when i >= 0; -- 12/2 위키 조회수 촉 중단, 화제성 지수(hx)로 대체');
  s := replace(s, 'where v.total > 5000 order by v.total desc limit 3 loop', 'where v.total > 5000 order by v.total desc limit 0 loop');
  execute s;
end $$;

-- 정산에 hx 추가: 7일 뒤(ref.day) 화제성 지수 비교. 그날 값이 없으면 그 뒤 가장 가까운 날
do $$ declare s text := pg_get_functiondef('public.pm_settle'::regproc); begin
  if position('m.kind = ''hx''' in s) = 0 then
    s := replace(s, '      elsif m.kind = ''award'' then', '      elsif m.kind = ''hx'' then
        select (select idx from hype_day where kind = ''p'' and ref = m.ref->>''pa'' and day >= (m.ref->>''day'')::date order by day limit 1),
               (select idx from hype_day where kind = ''p'' and ref = m.ref->>''pb'' and day >= (m.ref->>''day'')::date order by day limit 1) into xa, xb;
        if xa is null or xb is null then ok := false; end if;
      elsif m.kind = ''award'' then');
    execute s;
  end if;
end $$;

-- 매시 촉 작업 앞에 하루 한 번 지수 계산
select cron.alter_job(jobid, command := 'select public.hype_daily(); select public.pm_generate(); select public.pm_settle();') from cron.job where jobname = 'dc-pm-hourly' and command not like '%hype_daily%';
