-- 129 판타지 리그 규칙 보강(11/30 David)
-- 1) 1:1 대결: 한 사람이 같은 두 배우 대결에 한 번만 점수(서버가 두 후보 번호로 묶어 셈. 대결 키를 바꿔 보내도 중복 안 됨)
-- 2) 동점: 새 팬 수, 표 수, 대결 승리 수, 5명을 먼저 채운 순
-- 3) 순위와 보상: 5명을 채운 팀만(상위 10%도 이 팀 수 기준)

create or replace function public.fl_parts(pid bigint, t0 timestamptz, t1 timestamptz) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'votes', (select count(*) from votes v join candidates c on c.id = v.candidate_id where c.person_id = pid and v.created_at >= t0 and v.created_at < t1)
           + (select count(*) from votes_archive v join candidates c on c.id = v.candidate_id where c.person_id = pid and v.created_at >= t0 and v.created_at < t1),
    'wins', (select count(*) from (select distinct l.user_id, least(l.win, l.lose), greatest(l.win, l.lose)
               from vs_log l join candidates c on c.id = l.win
               where l.kind = 'role' and l.user_id is not null and not l.bad and c.person_id = pid and l.at >= t0 and l.at < t1) d),
    'fans', (select count(*) from fan_follows f where f.person_id = pid and f.created_at >= t0 and f.created_at < t1))
$$;
revoke execute on function public.fl_parts(bigint, timestamptz, timestamptz) from public, anon, authenticated;

create or replace function public.fl_pp(pid bigint, t0 timestamptz, t1 timestamptz) returns int language sql stable security definer set search_path to 'public' as $$
  select (2 * (x->>'votes')::int + (x->>'wins')::int + 5 * (x->>'fans')::int) from (select fl_parts(pid, t0, t1) x) z
$$;

-- 팀 합계와 동점 기준
create or replace function public.fl_team(uid uuid, r int) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with k as (select fl_parts(person_id, greatest(added_at, fl_starts(r)), least(coalesce(dropped_at, now()), fl_starts(r + 1))) x
             from fl_pick where round = r and user_id = uid),
  s as (select coalesce(sum((x->>'votes')::int), 0) v, coalesce(sum((x->>'wins')::int), 0) w, coalesce(sum((x->>'fans')::int), 0) f from k)
  select jsonb_build_object('pts', 2 * v + w + 5 * f, 'votes', v, 'wins', w, 'fans', f,
    'full', (select count(*) from fl_pick where round = r and user_id = uid and dropped_at is null) >= 5,
    'full_at', (select max(added_at) from fl_pick where round = r and user_id = uid and dropped_at is null)) from s
$$;
revoke execute on function public.fl_team(uuid, int) from public, anon, authenticated;

create or replace function public.fl_total(uid uuid, r int) returns int language sql stable security definer set search_path to 'public' as $$
  select (fl_team(uid, r)->>'pts')::int
$$;

-- 순위표(5명 채운 팀만)
create or replace function public.fl_rank(r int) returns table(user_id uuid, rk bigint, pts int, fans int, votes int, wins int) language sql stable security definer set search_path to 'public' as $$
  with t as (select a.user_id, fl_team(a.user_id, r) x from (select distinct user_id from fl_pick where round = r) a)
  select user_id, rank() over (order by (x->>'pts')::int desc, (x->>'fans')::int desc, (x->>'votes')::int desc, (x->>'wins')::int desc, (x->>'full_at')::timestamptz),
    (x->>'pts')::int, (x->>'fans')::int, (x->>'votes')::int, (x->>'wins')::int
  from t where (x->>'full')::boolean
$$;
revoke execute on function public.fl_rank(int) from public, anon, authenticated;

create or replace function public.fl_board(lim int default 20) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('rank', b.rk, 'nickname', p.nickname, 'pts', b.pts, 'fans', b.fans, 'me', b.user_id = auth.uid()) order by b.rk, p.nickname), '[]'::jsonb)
  from (select * from fl_rank(fl_round()) order by rk limit least(greatest(lim, 1), 50)) b join profiles p on p.id = b.user_id
$$;
grant execute on function public.fl_board(int) to anon, authenticated;

create or replace function public.fl_me() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); used int; adds int; tm jsonb; rk bigint; teams int;
begin
  if u is null then return null; end if;
  select coalesce(sum(cost), 0) into used from fl_pick where round = r and user_id = u and dropped_at is null;
  select count(*) into adds from fl_pick where round = r and user_id = u and wk >= 2 and added_at >= season_starts(season_no(now()));
  tm := fl_team(u, r);
  select count(*) into teams from fl_rank(r);
  select x.rk into rk from fl_rank(r) x where x.user_id = u;
  return jsonb_build_object('round', r, 'week', wk, 'starts', fl_starts(r), 'ends', fl_starts(r + 1), 'budget', 100, 'used', used,
    'adds_left', case when wk <= 1 then null else greatest(0, 1 - adds) end, 'total', (tm->>'pts')::int, 'parts', tm,
    'picks', coalesce((select jsonb_agg(jsonb_build_object('pid', k.person_id, 'name', p.name, 'cost', k.cost, 'at', k.added_at,
        'pts', fl_pp(k.person_id, greatest(k.added_at, fl_starts(r)), least(now(), fl_starts(r + 1)))) order by k.cost desc, k.added_at)
      from fl_pick k join people p on p.id = k.person_id where k.round = r and k.user_id = u and k.dropped_at is null), '[]'::jsonb),
    'rank', rk, 'teams', teams, 'top10', greatest(1, ceil(teams * 0.1)::int));
end $$;
grant execute on function public.fl_me() to authenticated;
