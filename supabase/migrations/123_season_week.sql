-- 123 주간 캐스팅 시즌(플랫폼 설계 리뷰 2단계). 월 00:00 개막, 목 밤 12시(금 00:00 KST) 마감, 금 발표
-- 시즌 판 3~5개(배역 합 12개 안팎). 새 예약 작업 없음: 첫 방문자가 season_now를 부르면 그 주 시즌을 만들고,
-- 마감한 판은 기존 dc_round_tick(매일 00:05 KST)이 정산함
-- 시즌 1 = 2026-11-30(월) 주
create table if not exists public.season_week (
  no int primary key, starts timestamptz not null, closes timestamptz not null, created_at timestamptz not null default now()
);
create table if not exists public.season_pick (
  no int not null references public.season_week(no), topic_id text not null references public.topics(id), pos int not null, round int not null,
  primary key (no, topic_id)
);
alter table public.season_week enable row level security;
alter table public.season_pick enable row level security;
create policy "public read" on public.season_week for select using (true);
create policy "public read" on public.season_pick for select using (true);

create or replace function public.season_no(ts timestamptz default now()) returns int language sql immutable as $$
  select greatest(1, floor(extract(epoch from ts - '2026-11-30 00:00:00+09'::timestamptz) / 604800)::int + 1)
$$;
create or replace function public.season_starts(n int) returns timestamptz language sql immutable as $$
  select '2026-11-30 00:00:00+09'::timestamptz + (n - 1) * interval '7 days'
$$;

-- 그 주 시즌 만들기(이미 있으면 그대로). 마감이 지난 뒤 처음 불리면 판 없이 기록만 남김
create or replace function public.season_ensure(n int) returns void language plpgsql security definer set search_path to 'public' as $$
declare st timestamptz := season_starts(n); cl timestamptz := season_starts(n) + interval '4 days'; t record; k int := 0; tot int := 0;
begin
  insert into season_week(no, starts, closes) values (n, st, cl) on conflict do nothing;
  if not found or now() >= cl or now() < st then return; end if;
  for t in
    select tp.id, tp.season,
      (select count(*) from roles r where r.topic_id = tp.id and r.slot is not null and r.stage in ('dream','rumor')) nr
    from topics tp
    where tp.closed_at is null and tp.opens_at <= now() and tp.closes_at > now() and coalesce(tp.auto->>'status','') <> 'pending'
      and exists (select 1 from roles r where r.topic_id = tp.id and r.slot is not null and r.stage in ('dream','rumor'))
      and not exists (select 1 from season_pick sp where sp.topic_id = tp.id and sp.round = tp.season)
    order by (select count(*) from roles r where r.topic_id = tp.id and r.slot is not null and r.stage in ('dream','rumor')) between 2 and 4 desc,
      coalesce(tp.buzz, 0) desc, tp.opens_at desc
  loop
    exit when k >= 5 or (k >= 3 and tot >= 12);
    insert into season_pick(no, topic_id, pos, round) values (n, t.id, k, coalesce(t.season, 1)) on conflict do nothing;
    k := k + 1; tot := tot + t.nr;
  end loop;
  update topics set closes_at = cl where id in (select topic_id from season_pick where no = n) and closes_at is distinct from cl;
end $$;
revoke execute on function public.season_ensure(int) from public, anon, authenticated;

-- 시즌 판의 표(그 회차): 아직 남아 있는 표 + 다음 회차로 넘어가며 보관된 표
create or replace function public.season_votes(n int)
returns table(topic_id text, role_id bigint, user_id uuid, candidate_id bigint, weight int)
language sql stable security definer set search_path to 'public' as $$
  select r.topic_id, v.role_id, v.user_id, v.candidate_id, v.weight::int from season_pick sp join topics t on t.id = sp.topic_id and t.season = sp.round
    join roles r on r.topic_id = sp.topic_id join votes v on v.role_id = r.id where sp.no = n
  union all
  select r.topic_id, a.role_id, a.user_id, a.candidate_id, a.weight::int from season_pick sp join roles r on r.topic_id = sp.topic_id
    join votes_archive a on a.role_id = r.id and a.season = sp.round where sp.no = n
$$;
revoke execute on function public.season_votes(int) from public, anon, authenticated;

-- 시즌 판과 배역, 내 표, 발표 뒤에는 1위와 적중
create or replace function public.season_topics(n int) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare cl timestamptz := season_starts(n) + interval '4 days'; shown boolean := now() >= cl; u uuid := auth.uid(); res jsonb;
begin
  with sv as (select * from season_votes(n)),
  tally as (select role_id, candidate_id, sum(weight) w from sv group by 1, 2),
  tot as (select role_id, sum(w) s from tally group by 1),
  win as (select distinct on (role_id) role_id, candidate_id, w from tally order by role_id, w desc, candidate_id),
  mine as (select role_id, candidate_id from sv where user_id = u)
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id, 'title', t.title, 'cat', t.cat, 'poster', coalesce(t.work->>'poster', t.work->>'backdrop'),
      'roles', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', r.id, 'ch', r.ch, 'slot', r.slot,
          'mine', (select jsonb_build_object('cid', m.candidate_id, 'name', c.name) from mine m join candidates c on c.id = m.candidate_id where m.role_id = r.id),
          'win', case when shown then (select jsonb_build_object('cid', w.candidate_id, 'name', c.name, 'share', round(100.0 * w.w / nullif(tt.s, 0))) from win w join tot tt on tt.role_id = w.role_id join candidates c on c.id = w.candidate_id where w.role_id = r.id) end,
          'n', (select coalesce(s, 0) from tot where tot.role_id = r.id)
        ) order by array_position(array['male_lead','female_lead','lead','male_sub','female_sub','support'], r.slot), r.pos), '[]')
        from roles r where r.topic_id = t.id and r.slot is not null and r.stage in ('dream','rumor'))
    ) order by sp.pos), '[]') into res
  from season_pick sp join topics t on t.id = sp.topic_id where sp.no = n;
  return res;
end $$;
grant execute on function public.season_topics(int) to anon, authenticated;

-- 내 시즌 기록: 고른 배역 수, 발표 뒤 적중 수
create or replace function public.season_me(n int) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with sv as (select * from season_votes(n)),
  tally as (select role_id, candidate_id, sum(weight) w from sv group by 1, 2),
  win as (select distinct on (role_id) role_id, candidate_id from tally order by role_id, w desc, candidate_id),
  mine as (select role_id, candidate_id from sv where user_id = auth.uid())
  select jsonb_build_object(
    'roles', (select count(*) from season_pick sp join roles r on r.topic_id = sp.topic_id and r.slot is not null and r.stage in ('dream','rumor') where sp.no = n),
    'picked', (select count(*) from mine),
    'hits', case when now() >= season_starts(n) + interval '4 days' then (select count(*) from mine m join win w on w.role_id = m.role_id and w.candidate_id = m.candidate_id) end)
$$;
grant execute on function public.season_me(int) to anon, authenticated;

-- 시즌 안목 순위(발표 뒤): 적중 수, 같으면 고른 배역 수
create or replace function public.season_board(n int, lim int default 10) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with sv as (select * from season_votes(n)),
  tally as (select role_id, candidate_id, sum(weight) w from sv group by 1, 2),
  win as (select distinct on (role_id) role_id, candidate_id from tally order by role_id, w desc, candidate_id),
  per as (select s.user_id, count(*) picked, count(*) filter (where w.candidate_id = s.candidate_id) hits from sv s left join win w on w.role_id = s.role_id group by 1)
  select case when now() < season_starts(n) + interval '4 days' then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object('nickname', p.nickname, 'hits', x.hits, 'picked', x.picked) order by x.hits desc, x.picked desc)
    from (select * from per where hits > 0 order by hits desc, picked desc limit greatest(1, least(lim, 50))) x join profiles p on p.id = x.user_id), '[]') end
$$;
grant execute on function public.season_board(int, int) to anon, authenticated;

-- 화면용 한 번 호출: 이번 시즌(없으면 만들고), 판, 내 기록. 금~일은 발표 단계
create or replace function public.season_now() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare n int := season_no(now()); st timestamptz := season_starts(season_no(now())); cl timestamptz := season_starts(season_no(now())) + interval '4 days';
begin
  perform season_ensure(n);
  return jsonb_build_object('no', n, 'starts', st, 'closes', cl, 'next', st + interval '7 days',
    'phase', case when now() < cl then 'open' else 'result' end,
    'topics', season_topics(n), 'me', season_me(n),
    'board', case when now() >= cl then season_board(n, 5) end,
    'prev', case when n > 1 and now() < cl then jsonb_build_object('no', n - 1, 'me', season_me(n - 1), 'board', season_board(n - 1, 3)) end);
end $$;
grant execute on function public.season_now() to anon, authenticated;

-- 카드 덱은 이번 시즌 판을 먼저 보여 줌
do $$
declare d text := pg_get_functiondef('public.vote_deck(integer, text)'::regprocedure); x text;
begin
  x := replace(d, '+ case when b.id = want then 1000 else 0 end',
    '+ case when b.id = want then 1000 else 0 end + case when exists (select 1 from season_pick sp where sp.topic_id = b.id and sp.no = season_no(now()) and now() < season_starts(sp.no) + interval ''4 days'') then 400 else 0 end');
  if x = d then raise exception 'vote_deck 패치 위치를 못 찾음'; end if;
  execute x;
end $$;
