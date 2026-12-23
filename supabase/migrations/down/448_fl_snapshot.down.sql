-- 448 되돌리기: 순위와 주간 요약을 예전 계산으로. 급하면 update app_config set v = v || '{"on":false}' where k = 'fl_snap' 만으로 저장값을 안 읽음
-- fl_snap 표와 새 내부 함수는 남겨 두어도 아무 일도 하지 않음
select cron.alter_job((select jobid from cron.job where jobname = 'dc-fl-snap'), active := false);
update fl_snap set at = '-infinity', rows = '[]', trend = '{}' where true;

create or replace function public.fl_board(lim integer default 20)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with b as (
    select x.*, rank() over (order by x.rk) rk2 from fl_rank(fl_round()) x where public._acct_saved(x.user_id))
  select coalesce(jsonb_agg(jsonb_build_object('rank', b.rk2, 'nickname', case when p.private and p.id is distinct from auth.uid() then '비공개 회원' else p.nickname end, 'priv', (p.private and p.id is distinct from auth.uid()), 'pts', b.pts, 'fans', b.fans, 'me', b.user_id = auth.uid()) order by b.rk2, p.nickname), '[]'::jsonb)
  from (select * from b order by rk2 limit least(greatest(lim, 1), 50)) b join profiles p on p.id = b.user_id
$function$;

create or replace function public.fl_me()
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); used int; n int; st record; tm jsonb; rk bigint; teams int;
begin
  if u is null then return null; end if;
  select count(*), coalesce(sum(cost), 0) into n, used from fl_pick where round = r and user_id = u and dropped_at is null;
  select * into st from _fl_add_state(u, r);
  tm := fl_team(u, r);
  select count(*) into teams from fl_rank(r);
  select x.rk into rk from fl_rank(r) x where x.user_id = u;
  return jsonb_build_object('round', r, 'week', wk, 'starts', fl_starts(r), 'ends', fl_starts(r + 1), 'budget', 100, 'used', used,
    'adds_left', case when wk <= 1 then null when st.free then 5 - n else greatest(0, 1 - st.adds) end, 'free', st.free, 'done', st.done,
    'total', (tm->>'pts')::int, 'parts', tm,
    'picks', coalesce((select jsonb_agg(jsonb_build_object('pid', k.person_id, 'name', p.name, 'cost', k.cost, 'at', k.added_at,
        'pts', fl_pp(k.person_id, greatest(k.added_at, fl_starts(r)), least(now(), fl_starts(r + 1)))) order by k.cost desc, k.added_at)
      from fl_pick k join people p on p.id = k.person_id where k.round = r and k.user_id = u and k.dropped_at is null), '[]'::jsonb),
    'rank', rk, 'teams', teams, 'boost', (select b.person_id from fl_boost b where b.round = r and b.user_id = u and b.season = season_no(now())), 'top10', greatest(1, ceil(teams * 0.1)::int));
end $function$;

create or replace function public.fl_rank(r integer)
 returns table(user_id uuid, rk bigint, pts integer, fans integer, votes integer, wins integer)
 language sql stable security definer set search_path to 'public' as $function$
  with s as (select x.*, 2 * x.votes + x.wins + 5 * x.fans + coalesce((fl_extra(x.user_id, r)->>'total')::int, 0) p from fl_scores(r) x),
  f as (select k.user_id, max(k.added_at) full_at from fl_pick k where k.round = r and k.dropped_at is null group by k.user_id having count(*) >= 5)
  select s.user_id, rank() over (order by s.p desc, s.fans desc, s.votes desc, s.wins desc, f.full_at),
    s.p, s.fans, s.votes, s.wins
  from s join f on f.user_id = s.user_id
$function$;

create or replace function public.fl_week_digest()
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare s int := season_no(now()); r int := fl_round(); x record; c int := 0; ws timestamptz := season_starts(season_no(now())); sp jsonb;
begin
  if not _fl_on() then return 0; end if;
  perform fl_price_adjust();
  sp := fl_spotlight(s);
  if exists (select 1 from fl_week where season = s and digest_at is not null) then return 0; end if;
  for x in
    select m.user_id, m.pod_id,
      rank() over (partition by m.pod_id order by (fl_team(m.user_id, r)->>'pts')::int desc) prk,
      count(*) over (partition by m.pod_id) pn,
      (select coalesce(sum(fl_pp(k.person_id, greatest(k.added_at, ws), least(coalesce(k.dropped_at, now()), now()))), 0)
         from fl_pick k where k.round = r and k.user_id = m.user_id and coalesce(k.dropped_at, now()) > ws) wpts
    from fl_pod_member m
    where m.round = r loop
    insert into notices(user_id, kind, body, link) values (x.user_id, 'league',
      '이번 주 리그 하이라이트: 내 배우들이 ' || x.wpts || '점을 모았어요. 조 ' || x.pn || '팀 중 ' || x.prk || '위' ||
      case when sp ? 'name' then '. 다음 주 주목 배우는 월요일에 공개돼요' else '' end, '#league');
    c := c + 1;
  end loop;
  update fl_week set digest_at = now() where season = s;
  return c;
end $function$;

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
