-- 445 되돌리기: 281의 fl_trend(배우와 날짜마다 fl_pp)
CREATE OR REPLACE FUNCTION public.fl_trend(r integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;
