-- 445: 리그 점수 흐름 그래프(fl_trend) 빠르게. 배우와 날짜마다 fl_pp를 부르던 것(100팀, 10일째 28초)을 라운드 기록을 한 번에 모아 세는 방식으로(0.8초).
-- 평균(avg)과 teams는 순위(fl_rank)에 드는 팀, 곧 지금 배우 5명을 채운 팀만. 내 팀은 5명이 안 돼도 me와 mine이 나옴. 채운 팀이 없으면 avg는 me로 채움
CREATE OR REPLACE FUNCTION public.fl_trend(r integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rr int := coalesce(r, fl_round()); s0 timestamptz := fl_starts(rr); e0 timestamptz := least(now(), s0 + interval '28 days'); u uuid := auth.uid(); out jsonb;
begin
  with days as (select s0 + make_interval(days => g) a, g from generate_series(0, least(27, floor(extract(epoch from (now() - s0)) / 86400)::int)) g),
  fu as materialized (select k.user_id from fl_pick k join profiles p on p.id = k.user_id
        where k.round = rr and k.dropped_at is null and p.test_tag is null group by k.user_id having count(*) >= 5),
  k as materialized (select k.user_id, k.person_id, greatest(k.added_at, s0) t0, least(coalesce(k.dropped_at, e0), e0) t1
        from fl_pick k join profiles p on p.id = k.user_id where k.round = rr and p.test_tag is null and (k.user_id = u or k.user_id in (select user_id from fu))),
  teams as (select distinct user_id from k),
  c as materialized (select c.id, c.person_id from candidates c where c.person_id in (select person_id from k)),
  -- 점수 기준은 fl_scores와 같음: 표 2, 대결 승리 1(한 사람이 같은 대결에 한 번), 새 팬 5
  ev as materialized (
    select c.person_id, v.created_at at, 2 w from c join votes v on v.candidate_id = c.id where v.created_at >= s0 and v.created_at < e0
    union all
    select c.person_id, v.created_at, 2 from c join votes_archive v on v.candidate_id = c.id where v.created_at >= s0 and v.created_at < e0
    union all
    select c.person_id, min(l.at), 1 from c join vs_log l on l.win = c.id
      where l.kind = 'role' and l.user_id is not null and not l.bad and l.at >= s0 and l.at < e0
      group by l.user_id, least(l.win, l.lose), greatest(l.win, l.lose), c.person_id
    union all
    select f.person_id, f.created_at, 5 from fan_follows f where f.person_id in (select person_id from k) and f.created_at >= s0 and f.created_at < e0),
  day_pts as materialized (select k.user_id, floor(extract(epoch from (ev.at - s0)) / 86400)::int g, sum(ev.w)::int pts
              from k join ev on ev.person_id = k.person_id and ev.at >= k.t0 and ev.at < k.t1 group by 1, 2),
  grid as (select t.user_id, d.g, d.a, coalesce(dp.pts, 0) pts from teams t cross join days d left join day_pts dp on dp.user_id = t.user_id and dp.g = d.g),
  cum as (select user_id, g, a, sum(pts) over (partition by user_id order by g) c from grid),
  per_day as (select g, a, round(coalesce(avg(c) filter (where user_id in (select user_id from fu)), max(c) filter (where user_id = u)), 1) avg_c, max(c) filter (where user_id = u) me_c from cum group by g, a)
  select jsonb_build_object('round', rr, 'starts', s0, 'teams', (select count(*) from fu),
    'mine', exists(select 1 from teams where user_id = u),
    'days', coalesce(jsonb_agg(jsonb_build_object('d', to_char(a at time zone 'Asia/Seoul', 'MM-DD'), 'me', me_c, 'avg', avg_c) order by g), '[]'))
  into out from per_day;
  return out;
end $function$;
