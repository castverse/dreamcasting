-- 125 3단계 교류(플랫폼 설계 리뷰): 안목 팔로우, 나와 닮은 안목, 친구 리그(크루 대신), 팬덤 대항전
-- 원칙: 친구 리그는 순위만(포인트 걸기, 내기 없음). 투표 마감 전에는 다른 사람의 픽을 보여 주지 않음

-- 시즌 기록(특정 유저): 고른 배역, 발표 뒤 적중
create or replace function public.season_user(n int, uid uuid) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with sv as (select * from season_votes(n)),
  tally as (select role_id, candidate_id, sum(weight) w from sv group by 1, 2),
  win as (select distinct on (role_id) role_id, candidate_id from tally order by role_id, w desc, candidate_id),
  mine as (select role_id, candidate_id from sv where user_id = uid)
  select jsonb_build_object('picked', (select count(*) from mine),
    'hits', case when now() >= season_starts(n) + interval '4 days' then (select count(*) from mine m join win w on w.role_id = m.role_id and w.candidate_id = m.candidate_id) end)
$$;
revoke execute on function public.season_user(int, uuid) from public, anon, authenticated;

-- 촉 적중(특정 유저)
create or replace function public.eye_user(uid uuid) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('hits', count(*) filter (where result = 'win'), 'n', count(*) filter (where result in ('win','lose')))
  from pm_bet where user_id = uid
$$;
revoke execute on function public.eye_user(uuid) from public, anon, authenticated;

-- 안목 팔로우
create table if not exists public.user_follow (
  follower uuid not null references public.profiles(id) on delete cascade,
  followee uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee), check (follower <> followee)
);
alter table public.user_follow enable row level security;
create policy "own read" on public.user_follow for select using (follower = auth.uid() or followee = auth.uid());

create or replace function public.user_follow_toggle(nick text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); t uuid; on_ boolean;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 팔로우해 주세요'; end if;
  select id into t from profiles where nickname = nick;
  if t is null then raise exception '그런 사람이 없어요'; end if;
  if t = u then raise exception '나는 팔로우할 수 없어요'; end if;
  if exists (select 1 from user_follow where follower = u and followee = t) then
    delete from user_follow where follower = u and followee = t; on_ := false;
  else
    if (select count(*) from user_follow where follower = u) >= 200 then raise exception '팔로우는 200명까지예요'; end if;
    insert into user_follow(follower, followee) values (u, t); on_ := true;
  end if;
  return jsonb_build_object('following', on_, 'followers', (select count(*) from user_follow where followee = t));
end $$;
grant execute on function public.user_follow_toggle(text) to authenticated;

create or replace function public.user_follow_stats(nick text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with t as (select id from profiles where nickname = nick)
  select jsonb_build_object(
    'followers', (select count(*) from user_follow where followee = (select id from t)),
    'following', (select count(*) from user_follow where follower = (select id from t)),
    'me', exists (select 1 from user_follow where follower = auth.uid() and followee = (select id from t)))
$$;
grant execute on function public.user_follow_stats(text) to anon, authenticated;

-- 내가 따르는 안목 + 나와 닮은 안목(같은 배역에 같은 후보를 고른 횟수)
create or replace function public.my_eyes(lim int default 10) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with me as (select auth.uid() id), n as (select season_no(now()) no),
  fl as (select f.followee id, f.created_at from user_follow f where f.follower = (select id from me)),
  myv as (select role_id, candidate_id from votes where user_id = (select id from me)
          union select role_id, candidate_id from votes_archive where user_id = (select id from me)),
  sim as (select x.user_id, count(*) same from (select user_id, role_id, candidate_id from votes union select user_id, role_id, candidate_id from votes_archive) x
          join myv on myv.role_id = x.role_id and myv.candidate_id = x.candidate_id
          where x.user_id <> (select id from me) and x.user_id not in (select id from fl) group by 1 having count(*) >= 2 order by 2 desc limit 5)
  select case when (select id from me) is null then null else jsonb_build_object(
    'following', coalesce((select jsonb_agg(jsonb_build_object('nickname', p.nickname, 'fame', p.fame,
        'season', season_user((select no from n), p.id), 'prev', case when (select no from n) > 1 then season_user((select no from n) - 1, p.id) end, 'eye', eye_user(p.id)) order by fl.created_at desc)
      from fl join profiles p on p.id = fl.id), '[]'),
    'similar', coalesce((select jsonb_agg(jsonb_build_object('nickname', p.nickname, 'same', s.same, 'eye', eye_user(p.id)) order by s.same desc)
      from sim s join profiles p on p.id = s.user_id), '[]')) end
$$;
grant execute on function public.my_eyes(int) to authenticated;

-- 친구 리그(크루 대신): 3~30명, 1인 5개까지. 시즌 적중과 촉 적중으로 순위만 매김
create table if not exists public.league (
  id bigserial primary key, name text not null check (char_length(name) between 2 and 20), code text not null unique,
  owner uuid not null references public.profiles(id) on delete cascade, created_at timestamptz not null default now()
);
create table if not exists public.league_member (
  league_id bigint not null references public.league(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(), primary key (league_id, user_id)
);
alter table public.league enable row level security;
alter table public.league_member enable row level security;
-- 리그 표는 RPC로만 읽음(정책 없음)

create or replace function public.league_create(nm text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); c text; lid bigint;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 만들어 주세요'; end if;
  nm := btrim(coalesce(nm, ''));
  if char_length(nm) < 2 or char_length(nm) > 20 then raise exception '리그 이름은 2~20자로 정해 주세요'; end if;
  if text_bad(nm) is not null then raise exception '이름에 쓸 수 없는 말이 있어요'; end if;
  if (select count(*) from league_member where user_id = u) >= 5 then raise exception '리그는 5개까지 들어갈 수 있어요'; end if;
  loop c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)); exit when not exists (select 1 from league where code = c); end loop;
  insert into league(name, code, owner) values (nm, c, u) returning id into lid;
  insert into league_member(league_id, user_id) values (lid, u);
  return jsonb_build_object('id', lid, 'code', c, 'name', nm);
end $$;
grant execute on function public.league_create(text) to authenticated;

create or replace function public.league_join(c text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); l league;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 들어와 주세요'; end if;
  select * into l from league where code = upper(btrim(coalesce(c, '')));
  if l.id is null then raise exception '그런 리그 코드가 없어요'; end if;
  if exists (select 1 from league_member where league_id = l.id and user_id = u) then return jsonb_build_object('id', l.id, 'name', l.name, 'already', true); end if;
  if (select count(*) from league_member where user_id = u) >= 5 then raise exception '리그는 5개까지 들어갈 수 있어요'; end if;
  if (select count(*) from league_member where league_id = l.id) >= 30 then raise exception '이 리그는 30명이 다 찼어요'; end if;
  insert into league_member(league_id, user_id) values (l.id, u);
  return jsonb_build_object('id', l.id, 'name', l.name);
end $$;
grant execute on function public.league_join(text) to authenticated;

create or replace function public.league_leave(lid bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  delete from league_member where league_id = lid and user_id = u;
  if not exists (select 1 from league_member where league_id = lid) then delete from league where id = lid; end if;
end $$;
grant execute on function public.league_leave(bigint) to authenticated;

create or replace function public.my_leagues() returns jsonb language sql stable security definer set search_path to 'public' as $$
  with me as (select auth.uid() id), n as (select season_no(now()) no),
  ls as (select l.* from league l join league_member m on m.league_id = l.id where m.user_id = (select id from me)),
  mem as (select m.league_id, jsonb_build_object('nickname', p.nickname, 'me', p.id = (select id from me), 'season', season_user((select no from n), p.id),
            'prev', case when (select no from n) > 1 then season_user((select no from n) - 1, p.id) end, 'eye', eye_user(p.id)) x
          from league_member m join profiles p on p.id = m.user_id where m.league_id in (select id from ls))
  select case when (select id from me) is null then null else coalesce((select jsonb_agg(jsonb_build_object(
    'id', ls.id, 'name', ls.name, 'code', ls.code, 'owner', ls.owner = (select id from me), 'season', (select no from n),
    'members', (select jsonb_agg(mem.x order by (mem.x->'season'->>'hits')::int desc nulls last, (mem.x->'prev'->>'hits')::int desc nulls last,
                 (mem.x->'season'->>'picked')::int desc, mem.x->>'nickname') from mem where mem.league_id = ls.id)
  ) order by ls.created_at) from ls), '[]'::jsonb) end
$$;
grant execute on function public.my_leagues() to authenticated;

-- 팬덤 대항전: 이번 시즌 주(월~오늘) 동안 오른 화력(팬 수 x5 + 표)과 새 팬
create or replace function public.fandom_week(lim int default 10) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with n as (select season_no(now()) no),
  last as (select max(day) d from fire_daily),
  d0 as (select least((season_starts((select no from n)) at time zone 'Asia/Seoul')::date - 1, (select d from last) - 1) d),
  a as (select f.person_id, f.score s1, f.fans, f.rank from fire_daily f where f.day = (select d from last)),
  b as (select f.person_id, f.score s0 from fire_daily f where f.day = (select d from d0)),
  nf as (select person_id, count(*) n from fan_follows where created_at >= season_starts((select no from n)) group by 1),
  g as (select a.person_id, a.s1 - coalesce(b.s0, 0) gain, a.rank, a.fans, coalesce(nf.n, 0) new_fans
        from a left join b on b.person_id = a.person_id left join nf on nf.person_id = a.person_id
        join people pp on pp.id = a.person_id and not coalesce(pp.blocked, false) and pp.died is null)
  select jsonb_build_object('no', (select no from n), 'from', (select d from d0) + 1, 'to', (select d from last),
    'top', coalesce((select jsonb_agg(jsonb_build_object('pid', g.person_id, 'name', p.name, 'gain', g.gain, 'new_fans', g.new_fans, 'fans', g.fans, 'rank', g.rank,
        'mine', exists (select 1 from fan_follows ff where ff.person_id = g.person_id and ff.user_id = auth.uid())) order by g.gain desc, g.rank)
      from (select * from g where g.gain > 0 order by gain desc, rank limit greatest(1, least(lim, 30))) g join people p on p.id = g.person_id), '[]'))
$$;
grant execute on function public.fandom_week(int) to anon, authenticated;
