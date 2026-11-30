-- 130 판타지 리그 점수 계산을 한 번에(팀이 늘어도 빠르게). 규칙은 129와 같음
create or replace function public.fl_scores(r int) returns table(user_id uuid, votes int, wins int, fans int) language sql stable security definer set search_path to 'public' as $$
  with k as (select user_id, person_id, greatest(added_at, fl_starts(r)) t0, least(coalesce(dropped_at, now()), fl_starts(r + 1)) t1 from fl_pick where round = r),
  ps as (select distinct person_id from k),
  s0 as (select fl_starts(r) t),
  ev as (
    select c.person_id, v.created_at at, 'v' k from votes v join candidates c on c.id = v.candidate_id where c.person_id in (select person_id from ps) and v.created_at >= (select t from s0)
    union all
    select c.person_id, v.created_at, 'v' from votes_archive v join candidates c on c.id = v.candidate_id where c.person_id in (select person_id from ps) and v.created_at >= (select t from s0)
    union all
    select c.person_id, min(l.at), 'w' from vs_log l join candidates c on c.id = l.win
      where l.kind = 'role' and l.user_id is not null and not l.bad and c.person_id in (select person_id from ps) and l.at >= (select t from s0)
      group by l.user_id, least(l.win, l.lose), greatest(l.win, l.lose), c.person_id
    union all
    select f.person_id, f.created_at, 'f' from fan_follows f where f.person_id in (select person_id from ps) and f.created_at >= (select t from s0))
  select k.user_id, count(*) filter (where ev.k = 'v')::int, count(*) filter (where ev.k = 'w')::int, count(*) filter (where ev.k = 'f')::int
  from k left join ev on ev.person_id = k.person_id and ev.at >= k.t0 and ev.at < k.t1
  group by k.user_id
$$;
revoke execute on function public.fl_scores(int) from public, anon, authenticated;

create or replace function public.fl_rank(r int) returns table(user_id uuid, rk bigint, pts int, fans int, votes int, wins int) language sql stable security definer set search_path to 'public' as $$
  with s as (select * from fl_scores(r)),
  f as (select user_id, max(added_at) full_at from fl_pick where round = r and dropped_at is null group by user_id having count(*) >= 5)
  select s.user_id, rank() over (order by 2 * s.votes + s.wins + 5 * s.fans desc, s.fans desc, s.votes desc, s.wins desc, f.full_at),
    2 * s.votes + s.wins + 5 * s.fans, s.fans, s.votes, s.wins
  from s join f on f.user_id = s.user_id
$$;

create or replace function public.fl_team(uid uuid, r int) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with k as (select fl_parts(person_id, greatest(added_at, fl_starts(r)), least(coalesce(dropped_at, now()), fl_starts(r + 1))) x
             from fl_pick where round = r and user_id = uid),
  s as (select coalesce(sum((x->>'votes')::int), 0) v, coalesce(sum((x->>'wins')::int), 0) w, coalesce(sum((x->>'fans')::int), 0) f from k)
  select jsonb_build_object('pts', 2 * v + w + 5 * f, 'votes', v, 'wins', w, 'fans', f,
    'full', (select count(*) from fl_pick where round = r and user_id = uid and dropped_at is null) >= 5,
    'full_at', (select max(added_at) from fl_pick where round = r and user_id = uid and dropped_at is null)) from s
$$;
