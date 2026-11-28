-- 103 유튜브 신호로 리메이크 추천 (Edge Function yt, 비밀값 YOUTUBE_API_KEY)
-- yt_signal: 최근 30일 안에 올라온 그 작품 관련 영상(제목에 작품명)의 조회수 합, 영상 수, 대표 영상, 한국 인기 급상승 동영상 포함 여부
-- 쓰는 곳: 1) 열린 리메이크 판의 광장 노출 점수(topics.buzz)에 가산 2) buzz_cards(판 자동 생성 후보 순위) 3) autogen remake 모드(옛 작품 리메이크 초안)
create table if not exists yt_signal (
  key text primary key, views30 bigint, vids int, top jsonb, trend boolean not null default false, at timestamptz not null default now()
);
alter table yt_signal enable row level security;

-- 조회 대상: 열린 리메이크 판의 원작 + 옛 작품(2016년 이전 한국 작품, 미국 드라마와 영화) 중 6일 넘게 조회 안 한 것. 하루 최대 n편
create or replace function public.yt_targets(n int default 40) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with open_t as (
    select distinct on (x.k) x.k, w.title, w.lang, case when split_part(x.k, ':', 1) = 'movie' then '영화' else '드라마' end med, 0::bigint pri
    from (select (case when t.work->>'kind' = '영화' then 'movie:' else 'tv:' end) || (t.work->>'tmdb_id') k from topics t
          where t.closed_at is null and t.cat in ('k2','us2k','k2us','k2cn','k2jp','k2tw','k2hk') and t.work->>'tmdb_id' is not null) x
    join ip_work w on w.key = x.k),
  pool as (
    select w.key k, w.title, w.lang, case when split_part(w.key, ':', 1) = 'movie' then '영화' else '드라마' end med,
      1 + row_number() over (partition by (w.lang = 'ko') order by w.pop desc nulls last) pri
    from ip_work w where w.year <= 2016 and not (coalesce(w.genres,'{}') && array['리얼리티','토크','뉴스','다큐멘터리','키즈','애니메이션','Reality','Talk','News','Documentary','Kids','Animation']) and w.grp && array['kr_classic','us_tv','us_film','netflix_tv','ott_tv']
      and not exists(select 1 from topics t where t.auto->>'key' = w.key or t.work->>'tmdb_id' = split_part(w.key, ':', 2))),
  allk as (select * from open_t union all select * from pool)
  select coalesce(jsonb_agg(jsonb_build_object('key', a.k, 'title', a.title, 'lang', a.lang, 'med', a.med) order by a.pri), '[]'::jsonb) from (
    select a.* from allk a left join yt_signal y on y.key = a.k
    where y.at is null or y.at < now() - interval '6 days'
    order by a.pri limit greatest(1, least(n, 90))) a
$$;
revoke execute on function public.yt_targets(int) from public, anon, authenticated;

-- 열린 리메이크 판의 광장 노출 점수에 유튜브 가산(최대 +15, 급상승 +5). buzz(하루 1회, 18:40 UTC) 뒤에 yt가 돌며 그날 점수에 더함
create or replace function public.yt_apply() returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  with t as (
    select t.id, y.views30 v, y.trend tr, y.top top, y.vids yn
    from topics t join yt_signal y on y.key = (case when t.work->>'kind' = '영화' then 'movie:' else 'tv:' end) || (t.work->>'tmdb_id')
    where t.closed_at is null and t.cat in ('k2','us2k','k2us','k2cn','k2jp','k2tw','k2hk') and y.at > now() - interval '8 days'),
  p as (select percentile_cont(0.9) within group (order by ln(1 + v)) p90 from t where v > 0)
  update topics x set
    buzz = least(100, coalesce((x.buzz_meta->>'base')::numeric, x.buzz) + round((15 * least(1, coalesce(ln(1 + coalesce(t.v,0)) / nullif((select p90 from p), 0), 0)) + case when t.tr then 5 else 0 end)::numeric, 1)),
    buzz_meta = coalesce(x.buzz_meta, '{}'::jsonb) || jsonb_build_object('base', coalesce((x.buzz_meta->>'base')::numeric, x.buzz), 'yt', jsonb_build_object('v30', t.v, 'n', t.yn, 'trend', t.tr, 'top', t.top))
  from t where x.id = t.id;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.yt_apply() from public, anon, authenticated;

-- 판 자동 생성 후보 순위(buzz_cards)에 유튜브 조회수 반영(차트에 없는 옛 작품도 조회수가 크면 후보)
create or replace function public.buzz_cards(n integer default 12) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with k as (select key from work_buzz union select key from yt_signal where at > now() - interval '8 days'),
  s as (
    select k.key, b.kr_best, b.kr_weeks, b.gl_best, b.trakt_trend, b.stream_channels, y.views30 yt, w.title, w.year, w.poster,
      (coalesce(11 - b.kr_best, 0) * 3 + coalesce(b.kr_weeks, 0) + coalesce(11 - b.gl_best, 0) * 1.5
        + greatest(0, 31 - coalesce(b.trakt_trend, 31)) * 0.3 + least(coalesce(b.stream_eps, 0), 5) * 0.4
        + case when coalesce(y.views30, 0) > 0 and y.at > now() - interval '8 days' then ln(1 + y.views30 / 10000.0) * 3 else 0 end
        + case when y.trend and y.at > now() - interval '8 days' then 5 else 0 end) score
    from k left join work_buzz b on b.key = k.key left join yt_signal y on y.key = k.key join ip_work w on w.key = k.key
    where coalesce(b.kr_best, 99) <= 10 or coalesce(b.gl_best, 99) <= 5 or coalesce(b.trakt_trend, 99) <= 20
      or (coalesce(y.views30, 0) >= 200000 and y.at > now() - interval '8 days')
    order by score desc limit greatest(1, least(n, 30)))
  select coalesce(jsonb_agg(jsonb_build_object('key', s.key, 'title', s.title, 'year', s.year, 'poster', s.poster,
      'kr', s.kr_best, 'krw', s.kr_weeks, 'gl', s.gl_best, 'tt', s.trakt_trend, 'ch', s.stream_channels, 'yt', s.yt,
      'tid', (select t.id from topics t where t.closed_at is null and t.opens_at <= now()
               and (t.auto->>'key' = s.key or (t.work->>'tmdb_id') = split_part(s.key, ':', 2)) limit 1)) order by s.score desc), '[]'::jsonb)
  from s
$$;
