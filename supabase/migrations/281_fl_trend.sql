-- 12/11 David: 리그 내 팀 점수를 지금 숫자만이 아니라 흐름으로, 그리고 전체 팀 평균(벤치마크)과 나란히.
-- 주식 지수 대비 내 수익률처럼 "시장을 이기고 있나"를 보게. 리그 리더보드 성격이라 공유 가능 범위(해자 v2)
-- 날짜별 누적 점수(표 2, 대결 승리 1, 새 팬 5. 주목 배우, 원석 카드, 보도 가산점은 빼고 같은 기준으로 비교)
-- 평균은 이번 라운드에 배우를 1명 이상 모신 팀(테스트 계정 제외). 하루 경계는 한국 시간 자정(라운드 시작과 같음)
create or replace function public.fl_trend(r int default null) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare rr int := coalesce(r, fl_round()); s0 timestamptz := fl_starts(coalesce(r, fl_round())); u uuid := auth.uid(); out jsonb;
begin
  with days as (select s0 + make_interval(days => g) a, s0 + make_interval(days => g + 1) b, g
                from generate_series(0, least(27, floor(extract(epoch from (now() - s0)) / 86400)::int)) g),
  k as (select k.user_id, k.person_id, k.added_at, coalesce(k.dropped_at, 'infinity'::timestamptz) dropped_at
        from fl_pick k join profiles p on p.id = k.user_id
        where k.round = rr and p.test_tag is null),
  teams as (select distinct user_id from k),
  day_pts as (select k.user_id, d.g, sum(fl_pp(k.person_id, greatest(k.added_at, d.a), least(k.dropped_at, d.b, now())))::int pts
              from k join days d on greatest(k.added_at, d.a) < least(k.dropped_at, d.b, now())
              group by k.user_id, d.g),
  grid as (select t.user_id, d.g, d.a, coalesce(dp.pts, 0) pts from teams t cross join days d left join day_pts dp on dp.user_id = t.user_id and dp.g = d.g),
  cum as (select user_id, g, a, sum(pts) over (partition by user_id order by g) c from grid),
  per_day as (select g, a, round(avg(c), 1) avg_c, max(c) filter (where user_id = u) me_c from cum group by g, a)
  select jsonb_build_object('round', rr, 'starts', s0, 'teams', (select count(*) from teams),
    'mine', exists(select 1 from teams where user_id = u),
    'days', coalesce(jsonb_agg(jsonb_build_object('d', to_char(a at time zone 'Asia/Seoul', 'MM-DD'), 'me', me_c, 'avg', avg_c) order by g), '[]'))
  into out from per_day;
  return out;
end $$;
revoke all on function public.fl_trend(int) from public;
grant execute on function public.fl_trend(int) to anon, authenticated;
