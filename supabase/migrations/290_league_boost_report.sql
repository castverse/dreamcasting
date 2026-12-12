-- 290 (12/12 David 결정): 판타지 리그 개편
-- 1) 주목 카드(레버리지): 자동으로 모두에게 주던 주목 배우 2배를 없애고, 유저가 내 팀 배우 한 명에게 원하는 시점에 거는 2배 카드(주마다 1번, 건 뒤부터 그 주 끝까지)
-- 2) 장기 보유 가산: 14일 넘게 계속 보유한 배우는 그 뒤 점수의 20%를 더 줌
-- 3) 리서치 리포트 표(fl_report)와 후보 계산(fl_report_feats), 화면용 읽기(fl_reports)
-- 4) 좌석 시트(fl_seat): 모신 뒤 점수, 주별 점수, 이번 주 재료, 후보 배역, 최신 의견, 일정 캐시

create table if not exists public.fl_boost(
  round int not null, user_id uuid not null, season int not null, person_id bigint not null,
  used_at timestamptz not null default now(), primary key(round, user_id, season));
alter table public.fl_boost enable row level security;

create or replace function public.fl_boost_use(pid bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare
  u uuid := auth.uid();
  r int := fl_round();
  s int := season_no(now());
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not exists (select 1 from fl_pick where round = r and user_id = u and person_id = pid and dropped_at is null) then
    raise exception '내 팀 배우에게만 걸 수 있어요';
  end if;
  insert into fl_boost(round, user_id, season, person_id) values (r, u, s, pid) on conflict do nothing;
  if not found then raise exception '이번 주 주목 카드는 이미 썼어요. 다음 주 월요일에 다시 생겨요'; end if;
  return fl_me();
end;
$f$;
revoke all on function public.fl_boost_use(bigint) from public, anon;
grant execute on function public.fl_boost_use(bigint) to authenticated;

create or replace function public.fl_extra(p_uid uuid, r integer) returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  with cfg as (select _fl_on() on_, _fl_since() since),
  k as (select k.person_id, k.cost, k.added_at, greatest(k.added_at, fl_starts(r), (select since from cfg)) t0,
               least(coalesce(k.dropped_at, now()), fl_starts(r + 1), now()) t1
        from fl_pick k where k.round = r and k.user_id = p_uid),
  bo as (select coalesce(sum(fl_pp(k.person_id, greatest(k.t0, season_starts(b.season), b.used_at), least(k.t1, season_starts(b.season + 1)))), 0)::int pts
         from fl_boost b join k on k.person_id = b.person_id
         where b.round = r and b.user_id = p_uid and greatest(k.t0, season_starts(b.season), b.used_at) < least(k.t1, season_starts(b.season + 1))),
  ho as (select coalesce(round(sum(fl_pp(k.person_id, greatest(k.t0, k.added_at + interval '14 days'), k.t1)) * 0.2), 0)::int pts
         from k where greatest(k.t0, k.added_at + interval '14 days') < k.t1),
  rk as (select coalesce(sum(fl_pp(k.person_id, greatest(k.t0, season_starts(c.season), c.used_at), least(k.t1, season_starts(c.season + 1)))), 0)::int pts
         from k join fl_card c on c.round = r and c.user_id = p_uid and c.kind = 'rookie'
         where k.cost <= 8 and greatest(k.t0, season_starts(c.season), c.used_at) < least(k.t1, season_starts(c.season + 1))),
  nw as (select coalesce(sum(n.pts), 0)::int pts from fl_news_pts n
         where n.round = r and n.user_id = p_uid and n.created_at >= (select since from cfg)
           and not exists (select 1 from cast_signal s where s.id = n.signal_id and s.status = 'rejected'))
  select case when (select on_ from cfg)
    then jsonb_build_object('spot', bo.pts, 'boost', bo.pts, 'hold', ho.pts, 'rookie', rk.pts, 'news', nw.pts, 'total', bo.pts + ho.pts + rk.pts + nw.pts)
    else jsonb_build_object('spot', 0, 'boost', 0, 'hold', 0, 'rookie', 0, 'news', 0, 'total', 0) end
  from bo, ho, rk, nw
$f$;

-- 리서치 리포트
create table if not exists public.fl_report(
  season int not null, person_id bigint not null,
  opinion text not null check (opinion in ('buy', 'hold', 'watch')),
  conf text not null default 'mid' check (conf in ('low', 'mid', 'high')),
  exp_lo int, exp_mid int, exp_hi int,
  feats jsonb not null default '{}'::jsonb,
  points jsonb not null default '[]'::jsonb, risks jsonb not null default '[]'::jsonb,
  summary text, model text, created_at timestamptz not null default now(),
  result_pts int, result_avg numeric, hit boolean,
  primary key(season, person_id));
alter table public.fl_report enable row level security;

-- 후보 배우마다 판단 재료(서버 전용): 최근 점수 흐름, 촉매(소식), 보유율, 비용
create or replace function public.fl_report_feats(lim int default 60) returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  with r as (select fl_round() r, now() t),
  teams as (select greatest(count(distinct user_id), 1) n from fl_pick, r where fl_pick.round = r.r
            and not exists (select 1 from profiles p where p.id = fl_pick.user_id and p.test_tag is not null)),
  pool as (select fp.person_id pid, fp.cost, p.name from fl_price fp join people p on p.id = fp.person_id, r
           where fp.round = r.r and fl_eligible(fp.person_id) and not coalesce(p.blocked, false) and p.died is null),
  f as (select pool.*,
          fl_pp(pid, r.t - interval '7 days', r.t) w1,
          fl_pp(pid, r.t - interval '14 days', r.t - interval '7 days') w0,
          (select count(*) from fl_pick k where k.round = r.r and k.person_id = pid and k.dropped_at is null
             and not exists (select 1 from profiles p where p.id = k.user_id and p.test_tag is not null)) own,
          (select coalesce(jsonb_agg(jsonb_build_object('kind', n.kind, 'title', n.title, 'pub', n.pub) order by n.pub desc), '[]'::jsonb)
             from (select * from news_item n where not n.hidden and n.pub > r.t - interval '21 days' and pool.name = any(n.names)
                     and n.kind in ('press', 'release', 'shoot', 'cast', 'award', 'variety') order by n.pub desc limit 5) n) news,
          (select count(*) from cast_signal s where s.person_id = pid and s.created_at > r.t - interval '21 days' and s.status <> 'rejected') sig
        from pool, r)
  select coalesce(jsonb_agg(x order by (x->>'score')::numeric desc), '[]'::jsonb) from (
    select jsonb_build_object('pid', pid, 'name', name, 'cost', cost, 'w1', w1, 'w0', w0,
      'own_pct', round(100.0 * own / (select n from teams)), 'news', news, 'sig', sig,
      'score', (w1 + w0) * 0.5 + jsonb_array_length(news) * 6 + sig * 8 + greatest(w1 - w0, 0) * 0.5) x
    from f where w1 + w0 > 0 or jsonb_array_length(news) > 0 or sig > 0
    order by (w1 + w0) * 0.5 + jsonb_array_length(news) * 6 + sig * 8 desc limit greatest(least(lim, 80), 5)) z
$f$;
revoke all on function public.fl_report_feats(int) from public, anon, authenticated;

-- 리포트 저장(서버 전용, Edge Function flreport가 부름)
create or replace function public.fl_report_put(p_season int, p_rows jsonb) returns int
language plpgsql security definer set search_path to 'public' as $f$
declare x jsonb; n int := 0;
begin
  for x in select * from jsonb_array_elements(p_rows) loop
    insert into fl_report(season, person_id, opinion, conf, exp_lo, exp_mid, exp_hi, feats, points, risks, summary, model)
    values (p_season, (x->>'pid')::bigint, x->>'opinion', coalesce(x->>'conf', 'mid'), (x->>'lo')::int, (x->>'mid')::int, (x->>'hi')::int,
            coalesce(x->'feats', '{}'), coalesce(x->'points', '[]'), coalesce(x->'risks', '[]'), x->>'summary', x->>'model')
    on conflict (season, person_id) do update set opinion = excluded.opinion, conf = excluded.conf, exp_lo = excluded.exp_lo,
      exp_mid = excluded.exp_mid, exp_hi = excluded.exp_hi, feats = excluded.feats, points = excluded.points,
      risks = excluded.risks, summary = excluded.summary, model = excluded.model, created_at = now();
    n := n + 1;
  end loop;
  return n;
end;
$f$;
revoke all on function public.fl_report_put(int, jsonb) from public, anon, authenticated;

-- 지난 리포트 채점(서버 전용): 발행 뒤 4주 점수가 그 주 리포트 배우 평균보다 높으면 영입 추천 적중
create or replace function public.fl_report_score() returns int
language plpgsql security definer set search_path to 'public' as $f$
declare n int := 0;
begin
  update fl_report r set result_pts = fl_pp(r.person_id, season_starts(r.season), season_starts(r.season + 4))
   where r.result_pts is null and season_starts(r.season + 4) <= now();
  update fl_report r set result_avg = a.av,
         hit = case r.opinion when 'buy' then r.result_pts >= a.av when 'hold' then r.result_pts >= a.av * 0.8 else null end
    from (select season, avg(result_pts) av from fl_report where result_pts is not null group by season) a
   where a.season = r.season and r.hit is null and r.result_pts is not null;
  get diagnostics n = row_count;
  return n;
end;
$f$;
revoke all on function public.fl_report_score() from public, anon, authenticated;

-- 화면용: 이번 주 리포트(최대 5장)와 리서치 성적
create or replace function public.fl_reports() returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare s int;
begin
  perform api_quota_hit('fl_reports', 200, 300);
  select max(season) into s from fl_report where season <= season_no(now());
  if s is null then return jsonb_build_object('season', null, 'items', '[]'::jsonb); end if;
  return jsonb_build_object('season', s, 'at', (select max(created_at) from fl_report where season = s),
    'items', coalesce((select jsonb_agg(jsonb_build_object('pid', r.person_id, 'name', p.name, 'opinion', r.opinion, 'conf', r.conf,
        'lo', r.exp_lo, 'mid', r.exp_mid, 'hi', r.exp_hi, 'points', r.points, 'risks', r.risks, 'summary', r.summary,
        'own_pct', r.feats->'own_pct', 'cost', r.feats->'cost')
        order by case r.opinion when 'buy' then 0 when 'hold' then 1 else 2 end, r.exp_mid desc nulls last)
      from fl_report r join people p on p.id = r.person_id where r.season = s), '[]'::jsonb),
    'record', (select jsonb_build_object('n', count(*), 'hit', count(*) filter (where hit)) from fl_report where hit is not null and opinion = 'buy'));
end;
$f$;
grant execute on function public.fl_reports() to anon, authenticated;

-- 좌석 시트: 내 팀 배우 한 명
create or replace function public.fl_seat(pid bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare
  u uuid := auth.uid();
  r int := fl_round();
  k record;
  nm text;
begin
  perform api_quota_hit('fl_seat', 300, 300);
  select name into nm from people where id = pid;
  select * into k from fl_pick where round = r and user_id = u and person_id = pid and dropped_at is null;
  return jsonb_build_object(
    'pid', pid, 'name', nm,
    'mine', k.person_id is not null,
    'since', k.added_at, 'cost', k.cost,
    'pts', case when k.person_id is not null then fl_pp(pid, greatest(k.added_at, fl_starts(r)), least(now(), fl_starts(r + 1))) end,
    'hold_days', case when k.person_id is not null then floor(extract(epoch from now() - k.added_at) / 86400)::int end,
    'boost', exists (select 1 from fl_boost b where b.round = r and b.user_id = u and b.season = season_no(now()) and b.person_id = pid),
    'boost_left', not exists (select 1 from fl_boost b where b.round = r and b.user_id = u and b.season = season_no(now())),
    'weeks', (select jsonb_agg(jsonb_build_object('w', s - (4 * r - 4), 'pts', fl_pp(pid, season_starts(s), least(now(), season_starts(s + 1)))) order by s)
              from generate_series(4 * r - 3, season_no(now())) s),
    'this_week', fl_parts(pid, season_starts(season_no(now())), now()),
    'roles', (select jsonb_agg(x) from (
        select jsonb_build_object('tid', ro.topic_id, 'title', t.title, 'role', ro.ch,
          'first', not exists (select 1 from candidates c2 where c2.role_id = ro.id and c2.id <> c.id
                                and (select coalesce(sum(v.weight), 0) from votes v where v.candidate_id = c2.id) > (select coalesce(sum(v.weight), 0) from votes v where v.candidate_id = c.id))) x
        from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
        where c.person_id = pid and coalesce(c.in_set, true) and t.closed_at is null and t.opens_at <= now() and coalesce(ro.stage, '') not in ('cast', 'airing')
        order by t.sort limit 4) z),
    'news', (select jsonb_agg(jsonb_build_object('kind', n.kind, 'title', n.title, 'pub', n.pub, 'id', n.id) order by n.pub desc)
             from (select * from news_item n where not n.hidden and nm = any(n.names) and n.pub > now() - interval '30 days' order by n.pub desc limit 3) n),
    'sched', (select url::jsonb from tmdb_cache where k = 'sc:' || nm and updated_at > now() - interval '7 days' limit 1),
    'report', (select jsonb_build_object('opinion', opinion, 'summary', summary, 'season', season) from fl_report where person_id = pid order by season desc limit 1));
end;
$f$;
grant execute on function public.fl_seat(bigint) to authenticated;

-- fl_me에 이번 주 주목 카드 대상
do $d$ declare d text; begin
  d := pg_get_functiondef('public.fl_me()'::regprocedure);
  d := replace(d, '''rank'', rk, ''teams'', teams,', '''rank'', rk, ''teams'', teams, ''boost'', (select b.person_id from fl_boost b where b.round = r and b.user_id = u and b.season = season_no(now())),');
  if position('''boost''' in d) = 0 then raise exception 'fl_me patch failed'; end if;
  execute d;
end;
$d$;
