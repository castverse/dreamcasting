-- 12/6 David 결정: 영입 시장을 판타지 스포츠 게임(FPL 등)처럼 정렬하고 걸러 볼 수 있게 숫자를 더 돌려줌
-- 추가: sel(이번 라운드 팀 가운데 이 배우를 가진 팀 비율 %), adds(최근 7일 영입 수), races(지금 투표 중인 판에서 후보로 오른 배역 수), reg(후보 풀 권역)
-- 화면이 정렬과 거르기를 하므로 한 번에 최대 200명까지
create or replace function public.fl_market(q text default null::text, lim integer default 40)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare r int := fl_round(); qq text := nullif(btrim(coalesce(q, '')), ''); cur int := season_no(now()); s0 timestamptz := season_starts(season_no(now()) - 3);
  teams int;
begin
  perform fl_prices(r);
  select count(distinct user_id) into teams from fl_pick where round = r and dropped_at is null;
  return (
  with pr as (
    select p.id, p.name, fp.cost, m.why, m.hit
    from fl_price fp join people p on p.id = fp.person_id
    join lateral (
      select null::text why, 0 hit where qq is null
      union all select null, 0 where qq is not null and (p.name ilike '%' || qq || '%' or coalesce(p.name_en, '') ilike '%' || qq || '%')
      union all (select '《' || t.title || '》 ' || ro.ch || ' 역 후보', 1
        from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
        where qq is not null and c.person_id = p.id and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now())
          and (t.title ilike '%' || qq || '%' or ro.ch ilike '%' || qq || '%') limit 1)
      union all (select '《' || w.title || '》' || coalesce('(' || nullif(w.year::text, '') || ')', '') || ' 출연' || coalesce(', ' || case when cr.character ~ '[가-힣]' or w.title !~ '[가-힣]' then nullif(cr.character, '') end || ' 역', ''), 2
        from credit cr join work w on w.id = cr.work_id
        where qq is not null and cr.person_id = p.id and (w.title ilike '%' || qq || '%' or coalesce(w.title_en, '') ilike '%' || qq || '%' or coalesce(cr.character, '') ilike '%' || qq || '%')
        order by w.year desc nulls last limit 1)
      order by 2 limit 1) m on true
    where fp.round = r and not coalesce(p.blocked, false) and p.died is null and fl_eligible(p.id)),
  ev as (
    select c.person_id pid, v.created_at at, 2 w from votes v join candidates c on c.id = v.candidate_id where c.person_id in (select id from pr) and v.created_at >= s0
    union all
    select c.person_id, v.created_at, 2 from votes_archive v join candidates c on c.id = v.candidate_id where c.person_id in (select id from pr) and v.created_at >= s0
    union all
    select c.person_id, min(l.at), 1 from vs_log l join candidates c on c.id = l.win
      where l.kind = 'role' and l.user_id is not null and not l.bad and c.person_id in (select id from pr) and l.at >= s0
      group by l.user_id, least(l.win, l.lose), greatest(l.win, l.lose), c.person_id
    union all
    select f.person_id, f.created_at, 5 from fan_follows f where f.person_id in (select id from pr) and f.created_at >= s0),
  wk as (select pid, (cur - 3 + floor(extract(epoch from at - s0) / 604800))::int n, sum(w) pts, sum(w) filter (where at >= now() - interval '7 days') p7 from ev group by 1, 2),
  agg as (select pr.*, coalesce((select sum(p7) from wk where wk.pid = pr.id), 0)::int pts7,
      (select jsonb_agg(jsonb_build_object('no', n, 'from', (season_starts(n) at time zone 'Asia/Seoul')::date,
         'pts', coalesce((select pts from wk where wk.pid = pr.id and wk.n = g.n), 0)) order by n) from generate_series(cur - 3, cur) g(n)) hist
    from pr),
  top as (select * from agg order by hit, pts7 desc, cost desc, name limit least(greatest(lim, 1), 200))
  select coalesce(jsonb_agg(jsonb_build_object('pid', id, 'name', name, 'cost', cost, 'pts7', pts7, 'why', why, 'hist', hist,
      'mine', exists (select 1 from fl_pick k where k.round = r and k.user_id = auth.uid() and k.person_id = top.id and k.dropped_at is null),
      'sel', case when coalesce(teams, 0) > 0 then round(100.0 * (select count(distinct k.user_id) from fl_pick k where k.round = r and k.person_id = top.id and k.dropped_at is null) / teams) else 0 end,
      'adds', (select count(*) from fl_pick k where k.round = r and k.person_id = top.id and k.added_at > now() - interval '7 days'),
      'races', (select count(distinct c.role_id) from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
         where c.person_id = top.id and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now())),
      'reg', (select cp.region from cast_pool cp where cp.person_id = top.id and cp.region is not null limit 1))
      order by hit, pts7 desc, cost desc, name), '[]'::jsonb) from top);
end $function$;
