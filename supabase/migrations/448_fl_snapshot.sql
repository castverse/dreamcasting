-- 448: 리그 순위 빠르게. 점수 규칙은 그대로.
-- (1) 가산점과 주간 요약을 팀마다 따로 세지 않고 한 번에 셈 (2) 팀이 많아지면(app_config fl_snap.min, 기본 60팀) 10분마다 저장한 순위와 평균선을 읽음
-- 정산(fl_settle)은 언제나 저장값이 아니라 그 자리에서 계산한 fl_rank를 씀. 규칙: docs/rules/2026-12-23-league-snapshot.md
insert into app_config(k, v) values ('fl_snap', '{"on":true,"min":60}') on conflict (k) do nothing;

create table if not exists public.fl_snap(round int primary key, at timestamptz not null default now(), teams int not null, rows jsonb not null, trend jsonb not null, ms int);
alter table public.fl_snap enable row level security;
revoke all on public.fl_snap from public, anon, authenticated;

-- 여러 배우와 기간의 점수를 한 번에(기준은 fl_parts와 같음: 대결 승리는 기간 안에서 한 사람이 같은 대결에 한 번)
create or replace function public._fl_pts_many(p_i int[], p_pid bigint[], p_t0 timestamptz[], p_t1 timestamptz[])
returns table(i int, votes int, wins int, fans int, pts int) language sql stable security definer set search_path to 'public' as $function$
  with w as materialized (select * from unnest(p_i, p_pid, p_t0, p_t1) as w(i, pid, t0, t1) where w.t0 < w.t1),
  b as materialized (select min(t0) a, max(t1) z from w),
  c as materialized (select id, person_id from candidates where person_id in (select pid from w)),
  ev as materialized (
    select c.person_id, v.created_at at from c join votes v on v.candidate_id = c.id where v.created_at >= (select a from b) and v.created_at < (select z from b)
    union all
    select c.person_id, v.created_at from c join votes_archive v on v.candidate_id = c.id where v.created_at >= (select a from b) and v.created_at < (select z from b)),
  wl as materialized (
    select c.person_id, l.at, l.user_id, least(l.win, l.lose) lo, greatest(l.win, l.lose) hi from c join vs_log l on l.win = c.id
    where l.kind = 'role' and l.user_id is not null and not l.bad and l.at >= (select a from b) and l.at < (select z from b)),
  vv as (select w.i, count(*)::int n from w join ev on ev.person_id = w.pid and ev.at >= w.t0 and ev.at < w.t1 group by w.i),
  ww as (select d.i, count(*)::int n from (select distinct w.i, wl.user_id, wl.lo, wl.hi from w join wl on wl.person_id = w.pid and wl.at >= w.t0 and wl.at < w.t1) d group by d.i),
  ff as (select w.i, count(*)::int n from w join fan_follows f on f.person_id = w.pid and f.created_at >= w.t0 and f.created_at < w.t1 group by w.i)
  select w.i, coalesce(vv.n, 0), coalesce(ww.n, 0), coalesce(ff.n, 0), 2 * coalesce(vv.n, 0) + coalesce(ww.n, 0) + 5 * coalesce(ff.n, 0)
  from w left join vv on vv.i = w.i left join ww on ww.i = w.i left join ff on ff.i = w.i
$function$;

-- 라운드의 모든 팀 가산점(fl_extra와 같은 규칙). 가산점 규칙을 바꾸면 fl_extra와 함께 고칠 것
create or replace function public._fl_extras(r integer)
returns table(user_id uuid, total int) language sql stable security definer set search_path to 'public' as $function$
  with cfg as materialized (select _fl_on() on_, _fl_since() since),
  k as materialized (select k.user_id, k.person_id, k.cost, k.added_at, greatest(k.added_at, fl_starts(r), (select since from cfg)) t0,
               least(coalesce(k.dropped_at, now()), fl_starts(r + 1), now()) t1
        from fl_pick k where k.round = r and (select on_ from cfg)),
  w0 as (
    select 'b' kind, k.user_id, k.person_id, greatest(k.t0, season_starts(b.season), b.used_at) t0, least(k.t1, season_starts(b.season + 1)) t1
      from fl_boost b join k on k.person_id = b.person_id and k.user_id = b.user_id where b.round = r
    union all
    select 'h', k.user_id, k.person_id, greatest(k.t0, k.added_at + interval '14 days'), k.t1 from k
    union all
    select 'r', k.user_id, k.person_id, greatest(k.t0, season_starts(c.season), c.used_at), least(k.t1, season_starts(c.season + 1))
      from k join fl_card c on c.round = r and c.user_id = k.user_id and c.kind = 'rookie' where k.cost <= 8),
  w as materialized (select row_number() over ()::int i, * from w0 where t0 < t1),
  a as (select array_agg(i) i, array_agg(person_id) p, array_agg(t0) t0, array_agg(t1) t1 from w),
  p as (select m.i, m.pts from a, lateral _fl_pts_many(a.i, a.p, a.t0, a.t1) m where a.i is not null),
  s as (select w.user_id, coalesce(sum(p.pts) filter (where w.kind in ('b', 'r')), 0)::int
                          + coalesce(round(sum(p.pts) filter (where w.kind = 'h') * 0.2), 0)::int x
        from w join p on p.i = w.i group by w.user_id),
  nw as (select n.user_id, coalesce(sum(n.pts), 0)::int x from fl_news_pts n
         where n.round = r and (select on_ from cfg) and n.created_at >= (select since from cfg)
           and not exists (select 1 from cast_signal g where g.id = n.signal_id and g.status = 'rejected') group by n.user_id)
  select z.user_id, sum(z.x)::int from (select * from s union all select * from nw) z group by z.user_id
$function$;

create or replace function public.fl_rank(r integer)
 returns table(user_id uuid, rk bigint, pts integer, fans integer, votes integer, wins integer)
 language sql stable security definer set search_path to 'public' as $function$
  with x as materialized (select * from _fl_extras(r)),
  s as (select y.*, 2 * y.votes + y.wins + 5 * y.fans + coalesce(x.total, 0) p from fl_scores(r) y left join x on x.user_id = y.user_id),
  f as (select k.user_id, max(k.added_at) full_at from fl_pick k where k.round = r and k.dropped_at is null group by k.user_id having count(*) >= 5)
  select s.user_id, rank() over (order by s.p desc, s.fans desc, s.votes desc, s.wins desc, f.full_at),
    s.p, s.fans, s.votes, s.wins
  from s join f on f.user_id = s.user_id
$function$;

-- 쓸 수 있는 저장값: 스위치가 켜져 있고 30분 안에 만든 것
create or replace function public._fl_snap_ok(r integer) returns boolean language sql stable security definer set search_path to 'public' as $function$
  select coalesce((select (v->>'on')::boolean from app_config where k = 'fl_snap'), false)
     and exists (select 1 from fl_snap s where s.round = r and s.at > now() - interval '30 minutes')
$function$;

-- 화면용 순위: 저장값이 있으면 저장값, 없으면 바로 계산. 정산에는 쓰지 말 것
-- 저장값을 쓸 때도 보는 사람의 팀은 지금 점수로 바꿔 넣고, 그 사이 자리를 비운 팀은 빼서 내 순위와 순위표가 어긋나지 않게 함
create or replace function public._fl_rank_get(r integer)
 returns table(user_id uuid, rk bigint, pts integer, fans integer, votes integer, wins integer)
 language plpgsql stable security definer set search_path to 'public' as $function$
#variable_conflict use_column
declare u uuid := auth.uid(); tm jsonb;
begin
  if _fl_snap_ok(r) then
    if (select count(*) from fl_pick k where k.round = r and k.user_id = u and k.dropped_at is null) >= 5 then tm := fl_team(u, r); end if;
    return query
      with fu as materialized (select k.user_id from fl_pick k where k.round = r and k.dropped_at is null group by k.user_id having count(*) >= 5),
      o as materialized (select x.* from fl_snap s, lateral jsonb_to_recordset(s.rows) as x(user_id uuid, rk bigint, pts int, fans int, votes int, wins int) where s.round = r),
      a as (select o.* from o where o.user_id in (select fu.user_id from fu) and o.user_id is distinct from u
            union all
            select u, coalesce((select o.rk from o where o.user_id = u), 9999999), (tm->>'pts')::int, (tm->>'fans')::int, (tm->>'votes')::int, (tm->>'wins')::int where tm is not null)
      select a.user_id, rank() over (order by a.pts desc, a.fans desc, a.votes desc, a.wins desc, a.rk), a.pts, a.fans, a.votes, a.wins from a;
  else
    return query select * from fl_rank(r);
  end if;
end $function$;

-- 점수 흐름 계산. p_snap이면 내 팀만 세고 평균선은 저장값에서
create or replace function public._fl_trend(rr integer, u uuid, p_snap jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare s0 timestamptz := fl_starts(rr); e0 timestamptz := least(now(), s0 + interval '28 days'); out jsonb;
begin
  with days as (select s0 + make_interval(days => g) a, g from generate_series(0, least(27, floor(extract(epoch from (now() - s0)) / 86400)::int)) g),
  fu as materialized (select k.user_id from fl_pick k join profiles p on p.id = k.user_id
        where p_snap is null and k.round = rr and k.dropped_at is null and p.test_tag is null group by k.user_id having count(*) >= 5),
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
  per_day as (select d.g, d.a, case when p_snap is null
        then round(coalesce(avg(cum.c) filter (where cum.user_id in (select user_id from fu)), max(cum.c) filter (where cum.user_id = u)), 1)
        else coalesce((p_snap->'avg'->>d.g)::numeric, (p_snap->'avg'->>-1)::numeric) end avg_c,
      max(cum.c) filter (where cum.user_id = u) me_c from days d join cum on cum.g = d.g group by d.g, d.a)
  select jsonb_build_object('round', rr, 'starts', s0, 'teams', case when p_snap is null then (select count(*) from fu) else (p_snap->>'teams')::int end,
    'mine', exists(select 1 from teams where user_id = u),
    'days', coalesce(jsonb_agg(jsonb_build_object('d', to_char(a at time zone 'Asia/Seoul', 'MM-DD'), 'me', me_c, 'avg', avg_c) order by g), '[]'))
  into out from per_day;
  return out;
end $function$;

create or replace function public.fl_trend(r integer default null::integer)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare rr int := coalesce(r, fl_round()); u uuid := auth.uid(); sn jsonb;
begin
  -- 내 팀이 없는 사람은 예전처럼 평균만 보이므로 저장값의 날짜 줄을 그대로 씀
  if _fl_snap_ok(rr) then select s.trend into sn from fl_snap s where s.round = rr; end if;
  if sn is not null and not exists (select 1 from fl_pick k join profiles p on p.id = k.user_id where k.round = rr and k.user_id = u and p.test_tag is null) then return sn->'full'; end if;
  return _fl_trend(rr, u, sn);
end $function$;

-- 저장(예약 작업 dc-fl-snap이 10분마다). 팀이 적으면 아무것도 하지 않음
create or replace function public.fl_snap_refresh(p_force boolean default false)
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare r int := fl_round(); cfg jsonb := (select v from app_config where k = 'fl_snap'); n int; rs jsonb; tr jsonb; t timestamptz := clock_timestamp();
begin
  -- 끝난 라운드 줄은 비움(탈퇴한 사람의 점수가 남지 않게)
  update fl_snap set at = '-infinity', rows = '[]', trend = '{}' where round <> r and rows <> '[]';
  if not coalesce((cfg->>'on')::boolean, false) then return 0; end if;
  select count(*) into n from (select 1 from fl_pick where round = r and dropped_at is null group by user_id having count(*) >= 5) x;
  if n < coalesce((cfg->>'min')::int, 60) and not p_force then
    update fl_snap set at = '-infinity', rows = '[]', trend = '{}' where round = r and rows <> '[]'; return 0; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.rk), '[]') into rs from fl_rank(r) x;
  tr := _fl_trend(r, null, null);
  tr := jsonb_build_object('teams', tr->'teams', 'avg', coalesce((select jsonb_agg(d->'avg' order by o) from jsonb_array_elements(tr->'days') with ordinality e(d, o)), '[]'), 'full', tr);
  insert into fl_snap(round, at, teams, rows, trend, ms) values (r, now(), n, rs, tr, (extract(epoch from clock_timestamp() - t) * 1000)::int)
    on conflict (round) do update set at = excluded.at, teams = excluded.teams, rows = excluded.rows, trend = excluded.trend, ms = excluded.ms;
  return n;
end $function$;

create or replace function public.fl_board(lim integer default 20)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with b as (
    select x.*, rank() over (order by x.rk) rk2 from _fl_rank_get(fl_round()) x where public._acct_saved(x.user_id))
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
  select count(*), max(x.rk) filter (where x.user_id = u) into teams, rk from _fl_rank_get(r) x;
  return jsonb_build_object('round', r, 'week', wk, 'starts', fl_starts(r), 'ends', fl_starts(r + 1), 'budget', 100, 'used', used,
    'adds_left', case when wk <= 1 then null when st.free then 5 - n else greatest(0, 1 - st.adds) end, 'free', st.free, 'done', st.done,
    'total', (tm->>'pts')::int, 'parts', tm,
    'picks', coalesce((select jsonb_agg(jsonb_build_object('pid', k.person_id, 'name', p.name, 'cost', k.cost, 'at', k.added_at,
        'pts', fl_pp(k.person_id, greatest(k.added_at, fl_starts(r)), least(now(), fl_starts(r + 1)))) order by k.cost desc, k.added_at)
      from fl_pick k join people p on p.id = k.person_id where k.round = r and k.user_id = u and k.dropped_at is null), '[]'::jsonb),
    'rank', rk, 'teams', teams, 'boost', (select b.person_id from fl_boost b where b.round = r and b.user_id = u and b.season = season_no(now())), 'top10', greatest(1, ceil(teams * 0.1)::int));
end $function$;

create or replace function public.fl_week_digest()
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare s int := season_no(now()); r int := fl_round(); x record; c int := 0; ws timestamptz := season_starts(season_no(now())); sp jsonb;
begin
  if not _fl_on() then return 0; end if;
  perform fl_price_adjust();
  sp := fl_spotlight(s);
  if exists (select 1 from fl_week where season = s and digest_at is not null) then return 0; end if;
  for x in
    with k as materialized (select row_number() over ()::int i, k.user_id, k.person_id, k.added_at, k.dropped_at
        from fl_pick k where k.round = r and k.user_id in (select m.user_id from fl_pod_member m where m.round = r)),
    a as (select array_agg(i) i, array_agg(person_id) p, array_agg(greatest(added_at, fl_starts(r))) t0, array_agg(least(coalesce(dropped_at, now()), fl_starts(r + 1))) t1,
                 array_agg(greatest(added_at, ws)) w0, array_agg(least(coalesce(dropped_at, now()), now())) w1 from k),
    tp as materialized (select k.user_id, sum(q.pts)::int pts from a, lateral _fl_pts_many(a.i, a.p, a.t0, a.t1) q join k on k.i = q.i group by k.user_id),
    wp as materialized (select k.user_id, sum(q.pts)::int pts from a, lateral _fl_pts_many(a.i, a.p, a.w0, a.w1) q join k on k.i = q.i group by k.user_id),
    ex as materialized (select * from _fl_extras(r))
    select m.user_id, m.pod_id,
      rank() over (partition by m.pod_id order by coalesce(tp.pts, 0) + coalesce(ex.total, 0) desc) prk,
      count(*) over (partition by m.pod_id) pn, coalesce(wp.pts, 0) wpts
    from fl_pod_member m left join tp on tp.user_id = m.user_id left join wp on wp.user_id = m.user_id left join ex on ex.user_id = m.user_id
    where m.round = r loop
    insert into notices(user_id, kind, body, link) values (x.user_id, 'league',
      '이번 주 리그 하이라이트: 내 배우들이 ' || x.wpts || '점을 모았어요. 조 ' || x.pn || '팀 중 ' || x.prk || '위' ||
      case when sp ? 'name' then '. 다음 주 주목 배우는 월요일에 공개돼요' else '' end, '#league');
    c := c + 1;
  end loop;
  update fl_week set digest_at = now() where season = s;
  return c;
end $function$;

revoke all on function public._fl_pts_many(int[], bigint[], timestamptz[], timestamptz[]), public._fl_extras(int), public._fl_snap_ok(int), public._fl_rank_get(int), public._fl_trend(int, uuid, jsonb), public.fl_snap_refresh(boolean) from public, anon, authenticated;

-- 묶음(dc-m-fill)에 넣지 않음: 시간 초과는 _job_try가 못 잡아 다른 조각까지 취소되므로 따로 둠
select cron.schedule('dc-fl-snap', '6-56/10 * * * *', 'select public.fl_snap_refresh()');
