-- 127 판타지 캐스팅 리그(게임 레이어, 플랫폼 설계 리뷰 기본값)
-- 4주 한 라운드(시즌 4개), 배우 5명, 캐스팅 비용 예산 100, 2주차부터 주 1회 영입. 포인트로 예산을 살 수 없고, 거래와 내기 없음
-- 배우 점수(영입한 뒤에 생긴 것만): 광장 표 1표 2점, 1:1 대결 승리 1점, 새 팬 1명 5점
-- 캐스팅 비용: 라운드 시작 때 화력 순위로 정해서 라운드 내내 고정(30, 24, 18, 12, 8)

create or replace function public.fl_round(ts timestamptz default now()) returns int language sql stable set search_path to 'public' as $$
  select greatest(1, ceil(season_no(ts) / 4.0)::int)
$$;
create or replace function public.fl_starts(r int) returns timestamptz language sql stable set search_path to 'public' as $$
  select season_starts(4 * r - 3)
$$;

create table if not exists public.fl_price (
  round int not null, person_id bigint not null references public.people(id) on delete cascade,
  cost int not null check (cost between 1 and 100), primary key (round, person_id)
);
create table if not exists public.fl_pick (
  id bigserial primary key, round int not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  person_id bigint not null references public.people(id) on delete cascade,
  cost int not null, added_at timestamptz not null default now(), dropped_at timestamptz
);
create index if not exists fl_pick_user on public.fl_pick(round, user_id);
alter table public.fl_price enable row level security;
alter table public.fl_pick enable row level security;
create policy "public read" on public.fl_price for select using (true);

-- 배우 점수(기간)
create or replace function public.fl_pp(pid bigint, t0 timestamptz, t1 timestamptz) returns int language sql stable security definer set search_path to 'public' as $$
  select (2 * ((select count(*) from votes v join candidates c on c.id = v.candidate_id where c.person_id = pid and v.created_at >= t0 and v.created_at < t1)
             + (select count(*) from votes_archive v join candidates c on c.id = v.candidate_id where c.person_id = pid and v.created_at >= t0 and v.created_at < t1))
        + (select count(*) from vs_log l join candidates c on c.id = l.win where l.kind = 'role' and l.user_id is not null and c.person_id = pid and l.at >= t0 and l.at < t1)
        + 5 * (select count(*) from fan_follows f where f.person_id = pid and f.created_at >= t0 and f.created_at < t1))::int
$$;
revoke execute on function public.fl_pp(bigint, timestamptz, timestamptz) from public, anon, authenticated;

-- 시장: 지금 열린 판의 후보 배우(작고, 차단 제외). 가격이 없으면 화력 순위로 정해 고정
create or replace function public.fl_prices(r int) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  insert into fl_price(round, person_id, cost)
  select r, p.id, case when f.rank <= 10 then 30 when f.rank <= 30 then 24 when f.rank <= 80 then 18 when f.rank <= 200 then 12 else 8 end
  from people p
  left join lateral (select rank from fire_daily d where d.person_id = p.id order by day desc limit 1) f on true
  where not coalesce(p.blocked, false) and p.died is null and p.tmdb_id is not null
    and exists (select 1 from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
                where c.person_id = p.id and c.kind = 'actor' and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()))
  on conflict do nothing;
end $$;
revoke execute on function public.fl_prices(int) from public, anon, authenticated;

create or replace function public.fl_market(q text default null, lim int default 40) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r int := fl_round();
begin
  perform fl_prices(r);
  return coalesce((select jsonb_agg(jsonb_build_object('pid', z.id, 'name', z.name, 'cost', z.cost, 'pts7', z.pts7,
      'mine', exists (select 1 from fl_pick k where k.round = r and k.user_id = auth.uid() and k.person_id = z.id and k.dropped_at is null)) order by z.pts7 desc, z.cost desc, z.name) from (
    select p.id, p.name, fp.cost, fl_pp(p.id, now() - interval '7 days', now()) pts7
    from fl_price fp join people p on p.id = fp.person_id
    where fp.round = r and not coalesce(p.blocked, false) and p.died is null
      and (q is null or btrim(q) = '' or p.name ilike '%' || btrim(q) || '%' or coalesce(p.name_en, '') ilike '%' || btrim(q) || '%')
    order by 4 desc, fp.cost desc, p.name limit least(greatest(lim, 1), 80)) z), '[]'::jsonb);
end $$;
grant execute on function public.fl_market(text, int) to anon, authenticated;

-- 내 팀 점수
create or replace function public.fl_total(uid uuid, r int) returns int language sql stable security definer set search_path to 'public' as $$
  select coalesce(sum(fl_pp(k.person_id, greatest(k.added_at, fl_starts(r)), least(coalesce(k.dropped_at, now()), fl_starts(r + 1)))), 0)::int
  from fl_pick k where k.round = r and k.user_id = uid
$$;
revoke execute on function public.fl_total(uuid, int) from public, anon, authenticated;

create or replace function public.fl_me() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); used int; adds int;
begin
  if u is null then return null; end if;
  select coalesce(sum(cost), 0) into used from fl_pick where round = r and user_id = u and dropped_at is null;
  select count(*) into adds from fl_pick where round = r and user_id = u and wk >= 2 and added_at >= season_starts(season_no(now()));
  return jsonb_build_object('round', r, 'week', wk, 'starts', fl_starts(r), 'ends', fl_starts(r + 1), 'budget', 100, 'used', used,
    'adds_left', case when wk <= 1 then null else greatest(0, 1 - adds) end, 'total', fl_total(u, r),
    'picks', coalesce((select jsonb_agg(jsonb_build_object('pid', k.person_id, 'name', p.name, 'cost', k.cost, 'at', k.added_at,
        'pts', fl_pp(k.person_id, greatest(k.added_at, fl_starts(r)), least(now(), fl_starts(r + 1)))) order by k.cost desc, k.added_at)
      from fl_pick k join people p on p.id = k.person_id where k.round = r and k.user_id = u and k.dropped_at is null), '[]'::jsonb),
    'rank', (select rk from (select user_id, rank() over (order by fl_total(user_id, r) desc) rk from (select distinct user_id from fl_pick where round = r) a) b where user_id = u),
    'teams', (select count(distinct user_id) from fl_pick where round = r));
end $$;
grant execute on function public.fl_me() to authenticated;

create or replace function public.fl_add(pid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); c int; used int; n int; adds int;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 영입해 주세요'; end if;
  perform fl_prices(r);
  select cost into c from fl_price where round = r and person_id = pid;
  if c is null then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from people where id = pid and (coalesce(blocked, false) or died is not null)) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from fl_pick where round = r and user_id = u and person_id = pid and dropped_at is null) then raise exception '이미 내 팀에 있어요'; end if;
  select count(*), coalesce(sum(cost), 0) into n, used from fl_pick where round = r and user_id = u and dropped_at is null;
  if n >= 5 then raise exception '팀은 5명까지예요. 먼저 한 명을 내보내 주세요'; end if;
  if used + c > 100 then raise exception '캐스팅 비용이 모자라요. 남은 예산 %', 100 - used; end if;
  if wk >= 2 then
    select count(*) into adds from fl_pick where round = r and user_id = u and added_at >= season_starts(season_no(now()));
    if adds >= 1 then raise exception '2주차부터는 한 주에 한 명만 새로 영입할 수 있어요'; end if;
  end if;
  insert into fl_pick(round, user_id, person_id, cost) values (r, u, pid, c);
  return fl_me();
end $$;
grant execute on function public.fl_add(bigint) to authenticated;

create or replace function public.fl_drop(pid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  update fl_pick set dropped_at = now() where round = r and user_id = u and person_id = pid and dropped_at is null;
  if not found then raise exception '내 팀에 없는 배우예요'; end if;
  return fl_me();
end $$;
grant execute on function public.fl_drop(bigint) to authenticated;

create or replace function public.fl_board(lim int default 20) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with r as (select fl_round() r), t as (
    select k.user_id, fl_total(k.user_id, (select r from r)) pts, count(*) filter (where k.dropped_at is null) n
    from fl_pick k where k.round = (select r from r) group by k.user_id)
  select coalesce(jsonb_agg(jsonb_build_object('rank', rk, 'nickname', p.nickname, 'pts', pts, 'n', n, 'me', t2.user_id = auth.uid()) order by rk, p.nickname), '[]'::jsonb)
  from (select *, rank() over (order by pts desc) rk from t order by pts desc limit least(greatest(lim, 1), 50)) t2 join profiles p on p.id = t2.user_id
$$;
grant execute on function public.fl_board(int) to anon, authenticated;
