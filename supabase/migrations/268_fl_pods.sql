-- 268 (12/11 밤, 이슈 #55, 12/10 David 승인): 판타지 리그 자동 조, 주간 리듬, 캐스팅 소식 점수, 라운드 카드, 조 1위 보상, 존중 문구
-- 스위치 app_config fl_league {"on": false}. 켜고 끄기는 관리자 함수 fl_league_set(true/false)로(켤 때 since가 없으면 그 시각을 찍고, 있으면 그대로 둠)
--   since 뒤에 생긴 일에만 새 점수 규칙을 씀. since가 없으면 켜진 것으로 보지 않음. 끄면 새 점수가 화면과 순위에서 빠지고(다시 켜면 since가 그대로라 돌아옴)
--   (지난 라운드와 켜기 전 점수는 다시 계산하지 않음). 끄면 새 점수(주목 배우 2배, 신인 발굴 카드, 소식 점수)와 조 화면, 조 1위 보상이 모두 멈춤
-- 점수 규칙(이번 라운드부터, since 뒤)
--   주목 배우: 매주(월요일 시작 주) 1명. 그 주 그 배우가 받은 점수를 한 번 더(2배). 중견, 라이징 등급에서 지난주 점수가 가장 높은 배우, 최근 3주 주목 배우는 빼고(월요일 00:03 KST cron이 정함)
--   신인 발굴 카드(rookie): 라운드에 한 번, 쓴 때부터 그 주 끝까지 라이징, 원석 등급(섭외 등급 12, 8) 배우 점수 2배(그 주 주목 배우와 겹치면 한 번만)
--   전원 교체 카드(wildcard): 라운드에 한 번, 쓴 주(2주차부터)에는 영입 횟수 제한 없음
--   캐스팅 소식: 영입한 뒤 보도된(기사 시각 pub 기준) 내 배우의 확정 보도 20점, 검토 보도 5점(cast_signal, 같은 작품, 같은 단계는 한 번, 작품에 이어지지 않은 보도와 3일 넘게 지난 기사는 제외). 관리자가 오보(rejected)로 넘기면 회수
--   조: 라운드에 처음 영입할 때 같은 라운드, 같은 묶음(테스트 계정 qa끼리, AI 회원끼리, 그 밖의 실제 계정끼리) 조에 최대 10명씩. 라운드마다 새로 짬
--   보상: 지금 규칙(1위 300P, 상위 10% 150P, 완주 30P)에 조 1위 100P(5명 채운 팀이 3팀 이상인 조만)
-- 숨김만(삭제 없음). 표는 모두 RLS를 켜고 정책 없이 두어 RPC로만 읽고 씀
-- 되돌리기: down/268_fl_pods.down.sql (함수 원래 정의로, 새 표와 cron 제거)

insert into app_config(k, v) values ('fl_league', '{"on": false}'::jsonb) on conflict (k) do nothing;

create or replace function public._fl_on() returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (v->>'on')::boolean and coalesce(v->>'since', '') <> '' from app_config where k = 'fl_league'), false) $$;
create or replace function public._fl_since() returns timestamptz language sql stable security definer set search_path to 'public' as $$
  select case when _fl_on() then (select (v->>'since')::timestamptz from app_config where k = 'fl_league') else 'infinity'::timestamptz end $$;

-- 관리자 스위치: 켤 때 since가 없으면 지금 시각을 찍고 이미 참가한 사람을 조에 배정
create or replace function public.fl_league_set(p_on boolean) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v jsonb;
begin
  if auth.uid() is not null then perform admin_check(); end if;
  select coalesce(a.v, '{}'::jsonb) into v from app_config a where a.k = 'fl_league';
  v := coalesce(v, '{}'::jsonb) || jsonb_build_object('on', p_on);
  if p_on and coalesce(v->>'since', '') = '' then v := v || jsonb_build_object('since', now()); end if;
  insert into app_config(k, v) values ('fl_league', v) on conflict (k) do update set v = excluded.v;
  if p_on then perform fl_pod_fill(fl_round()); perform fl_spotlight(); end if;
  return v;
end $$;

create table if not exists public.fl_pod (
  id bigserial primary key,
  round int not null,
  grp text not null,
  created_at timestamptz not null default now());
create index if not exists fl_pod_round on public.fl_pod(round, grp);

create table if not exists public.fl_pod_member (
  round int not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  pod_id bigint not null references public.fl_pod(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (round, user_id));
create index if not exists fl_pod_member_pod on public.fl_pod_member(pod_id);

create table if not exists public.fl_pod_msg (
  id bigserial primary key,
  pod_id bigint not null references public.fl_pod(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 120),
  hidden boolean not null default false,
  reports int not null default 0,
  created_at timestamptz not null default now());
create index if not exists fl_pod_msg_pod on public.fl_pod_msg(pod_id, created_at desc);
create index if not exists fl_pod_msg_user on public.fl_pod_msg(user_id, created_at desc);
drop trigger if exists text_guard on public.fl_pod_msg;
create trigger text_guard before insert or update of body on public.fl_pod_msg for each row execute function text_guard('body');

create table if not exists public.fl_pod_report (
  msg_id bigint not null references public.fl_pod_msg(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (msg_id, user_id));

create table if not exists public.fl_week (
  season int primary key,
  round int not null,
  spotlight bigint references public.people(id) on delete set null,
  why text,
  digest_at timestamptz,
  created_at timestamptz not null default now());

create table if not exists public.fl_card (
  round int not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('rookie', 'wildcard')),
  season int not null,
  used_at timestamptz not null default now(),
  primary key (round, user_id, kind));

create table if not exists public.fl_news_pts (
  round int not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  person_id bigint not null,
  wk text not null,
  stage text not null check (stage in ('confirmed', 'rumor')),
  signal_id bigint not null references public.cast_signal(id) on delete cascade,
  pts int not null,
  created_at timestamptz not null default now(),
  primary key (round, user_id, person_id, wk, stage));

alter table public.fl_pod enable row level security;
alter table public.fl_pod_member enable row level security;
alter table public.fl_pod_msg enable row level security;
alter table public.fl_pod_report enable row level security;
alter table public.fl_week enable row level security;
alter table public.fl_card enable row level security;
alter table public.fl_news_pts enable row level security;

-- 조 배정: 같은 라운드, 같은 묶음에서 10명이 안 찬 첫 조, 없으면 새 조
create or replace function public._fl_pod_join(p_round int, p_uid uuid) returns bigint
language plpgsql security definer set search_path to 'public' as $$
declare g text; pid bigint;
begin
  select pod_id into pid from fl_pod_member where round = p_round and user_id = p_uid;
  if pid is not null then return pid; end if;
  select case when test_tag = 'qa' then 'qa' when member_kind = 'agent' then 'agent' else 'real' end into g from profiles where id = p_uid;
  if g is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('fl_pod:' || p_round || ':' || g));
  select p.id into pid from fl_pod p
    where p.round = p_round and p.grp = g and (select count(*) from fl_pod_member m where m.pod_id = p.id) < 10
    order by p.id limit 1;
  if pid is null then insert into fl_pod(round, grp) values (p_round, g) returning id into pid; end if;
  insert into fl_pod_member(round, user_id, pod_id) values (p_round, p_uid, pid) on conflict do nothing;
  return pid;
end $$;

create or replace function public._fl_pick_pod() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if _fl_on() then
    begin perform _fl_pod_join(new.round, new.user_id); exception when others then raise warning 'fl_pick_pod: %', sqlerrm; end; -- 조 배정 때문에 영입이 막히지 않게
  end if;
  return new;
end $$;
drop trigger if exists fl_pick_pod on public.fl_pick;
create trigger fl_pick_pod after insert on public.fl_pick for each row execute function _fl_pick_pod();

-- 스위치를 켤 때 이미 참가한 사람을 한 번에 배정(무작위 순서). 관리자 또는 서버만
create or replace function public.fl_pod_fill(r int default fl_round()) returns int
language plpgsql security definer set search_path to 'public' as $$
declare x record; n int := 0;
begin
  if auth.uid() is not null then perform admin_check(); end if;
  for x in select distinct k.user_id from fl_pick k where k.round = r
      and not exists (select 1 from fl_pod_member m where m.round = r and m.user_id = k.user_id) order by 1 loop
    if _fl_pod_join(r, x.user_id) is not null then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- 이번 주 주목 배우(처음 부른 사람이 정하고 fl_week에 저장)
create or replace function public.fl_spotlight(p_season int default season_no(now())) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r int := fl_round(season_starts(p_season)); w fl_week; pid bigint;
begin
  select * into w from fl_week where season = p_season;
  if not found then
    if not _fl_on() or p_season <> season_no(now()) then return null; end if;
    perform fl_prices(r);
    select fp.person_id into pid from fl_price fp join people p on p.id = fp.person_id
      where fp.round = r and fp.cost in (12, 18) and not coalesce(p.blocked, false) and p.died is null and fl_eligible(fp.person_id)
        and fp.person_id not in (select s.spotlight from fl_week s where s.season >= p_season - 3 and s.spotlight is not null)
      order by fl_pp(fp.person_id, season_starts(p_season - 1), season_starts(p_season)) desc, p.fans desc nulls last, fp.person_id
      limit 1;
    insert into fl_week(season, round, spotlight, why) values (p_season, r, pid, '지난주 점수가 가장 높은 중견, 라이징 배우')
      on conflict (season) do nothing;
    select * into w from fl_week where season = p_season;
  end if;
  if w.spotlight is null then return null; end if;
  return jsonb_build_object('season', w.season, 'pid', w.spotlight, 'name', (select name from people where id = w.spotlight), 'why', w.why,
    'starts', season_starts(w.season), 'ends', season_starts(w.season + 1));
end $$;

-- 새 규칙 점수(주목 배우, 신인 발굴 카드, 캐스팅 소식). 스위치가 꺼져 있으면 0
create or replace function public.fl_extra(p_uid uuid, r int) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with cfg as (select _fl_on() on_, _fl_since() since),
  k as (select k.person_id, k.cost, greatest(k.added_at, fl_starts(r), (select since from cfg)) t0,
               least(coalesce(k.dropped_at, now()), fl_starts(r + 1), now()) t1
        from fl_pick k where k.round = r and k.user_id = p_uid),
  wk as (select s.season, s.spotlight, season_starts(s.season) a, season_starts(s.season + 1) b from fl_week s where s.round = r),
  sp as (select coalesce(sum(fl_pp(k.person_id, greatest(k.t0, wk.a), least(k.t1, wk.b))), 0)::int pts
         from k join wk on wk.spotlight = k.person_id where greatest(k.t0, wk.a) < least(k.t1, wk.b)),
  rk as (select coalesce(sum(fl_pp(k.person_id, greatest(k.t0, season_starts(c.season), c.used_at), least(k.t1, season_starts(c.season + 1)))), 0)::int pts
         from k join fl_card c on c.round = r and c.user_id = p_uid and c.kind = 'rookie'
         where k.cost <= 12 and greatest(k.t0, season_starts(c.season), c.used_at) < least(k.t1, season_starts(c.season + 1))
           and not exists (select 1 from fl_week s where s.season = c.season and s.spotlight = k.person_id)),
  nw as (select coalesce(sum(n.pts), 0)::int pts from fl_news_pts n
         where n.round = r and n.user_id = p_uid and n.created_at >= (select since from cfg)
           and not exists (select 1 from cast_signal s where s.id = n.signal_id and s.status = 'rejected'))
  select case when (select on_ from cfg)
    then jsonb_build_object('spot', sp.pts, 'rookie', rk.pts, 'news', nw.pts, 'total', sp.pts + rk.pts + nw.pts)
    else jsonb_build_object('spot', 0, 'rookie', 0, 'news', 0, 'total', 0) end
  from sp, rk, nw
$$;

-- 캐스팅 소식 점수: 보도가 들어오거나 배우가 이어질 때, 그 배우를 지금 팀에 둔 사람에게(영입 뒤 보도만)
create or replace function public._fl_signal_pts() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r int := fl_round(); at timestamptz; wk text;
begin
  if not _fl_on() or new.person_id is null or new.stage not in ('confirmed', 'rumor') or coalesce(new.status, '') = 'rejected' then return new; end if;
  -- 기사 시각(pub)이 기준. 우리가 늦게 저장했거나 지난 기사를 다시 읽은 것은 3일 넘으면 제외
  at := least(coalesce(new.pub, new.created_at), new.created_at);
  if at < _fl_since() or at < now() - interval '3 days' then return new; end if;
  -- 같은 작품 판정: 작품(한 번 정해지면 안 바뀜), 판, 배역 연결 순서. 어디에도 이어지지 않은 보도는 점수 없음
  wk := coalesce('w:' || new.work_id::text, 't:' || new.topic_id, 'r:' || new.role_id::text);
  if wk is null then return new; end if;
  insert into fl_news_pts(round, user_id, person_id, wk, stage, signal_id, pts)
  select r, k.user_id, new.person_id, wk, new.stage, new.id, case new.stage when 'confirmed' then 20 else 5 end
  from fl_pick k
  where k.round = r and k.person_id = new.person_id and k.dropped_at is null and k.added_at <= at
    -- 같은 보도가 나중에 판에 이어져 다시 들어와도 한 번만
    and not exists (select 1 from fl_news_pts n where n.signal_id = new.id and n.user_id = k.user_id and n.stage = new.stage)
  on conflict do nothing;
  return new;
exception when others then
  raise warning 'fl_signal_pts: %', sqlerrm; -- 리그 점수 때문에 보도 저장이 막히지 않게
  return new;
end $$;
drop trigger if exists fl_signal_pts on public.cast_signal;
create trigger fl_signal_pts after insert or update of person_id, stage, status, topic_id, work_id, role_id on public.cast_signal
  for each row execute function _fl_signal_pts();

-- 기존 점수 함수: 새 규칙 점수를 더함(스위치가 꺼져 있으면 예전과 같음)
create or replace function public.fl_rank(r integer)
 returns table(user_id uuid, rk bigint, pts integer, fans integer, votes integer, wins integer)
 language sql stable security definer set search_path to 'public' as $function$
  with s as (select x.*, 2 * x.votes + x.wins + 5 * x.fans + coalesce((fl_extra(x.user_id, r)->>'total')::int, 0) p from fl_scores(r) x),
  f as (select k.user_id, max(k.added_at) full_at from fl_pick k where k.round = r and k.dropped_at is null group by k.user_id having count(*) >= 5)
  select s.user_id, rank() over (order by s.p desc, s.fans desc, s.votes desc, s.wins desc, f.full_at),
    s.p, s.fans, s.votes, s.wins
  from s join f on f.user_id = s.user_id
$function$;

create or replace function public.fl_team(uid uuid, r integer)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with k as (select fl_parts(person_id, greatest(added_at, fl_starts(r)), least(coalesce(dropped_at, now()), fl_starts(r + 1))) x
             from fl_pick where round = r and user_id = uid),
  s as (select coalesce(sum((x->>'votes')::int), 0) v, coalesce(sum((x->>'wins')::int), 0) w, coalesce(sum((x->>'fans')::int), 0) f from k),
  e as (select fl_extra(uid, r) ex)
  select jsonb_build_object('pts', 2 * v + w + 5 * f + coalesce((ex->>'total')::int, 0), 'votes', v, 'wins', w, 'fans', f, 'extra', ex,
    'full', (select count(*) from fl_pick where round = r and user_id = uid and dropped_at is null) >= 5,
    'full_at', (select max(added_at) from fl_pick where round = r and user_id = uid and dropped_at is null)) from s, e
$function$;

-- 영입: 전원 교체 카드를 쓴 주에는 횟수 제한 없음. 존중 문구(자리 비우기, 섭외 예산)
create or replace function public.fl_add(pid bigint)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); c int; used int; n int; adds int;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 영입해 주세요'; end if;
  perform fl_prices(r);
  select cost into c from fl_price where round = r and person_id = pid;
  if c is null or not fl_eligible(pid) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from people where id = pid and (coalesce(blocked, false) or died is not null)) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from fl_pick where round = r and user_id = u and person_id = pid and dropped_at is null) then raise exception '이미 내 팀에 있어요'; end if;
  select count(*), coalesce(sum(cost), 0) into n, used from fl_pick where round = r and user_id = u and dropped_at is null;
  if n >= 5 then raise exception '팀은 5명까지예요. 먼저 한 자리를 비워 주세요'; end if;
  if used + c > 100 then raise exception '섭외 예산이 모자라요. 남은 예산 %', 100 - used; end if;
  if wk >= 2 and not (_fl_on() and exists (select 1 from fl_card where round = r and user_id = u and kind = 'wildcard' and season = season_no(now()))) then
    select count(*) into adds from fl_pick where round = r and user_id = u and added_at >= season_starts(season_no(now()));
    if adds >= 1 then raise exception '2주차부터는 한 주에 한 명만 새로 영입할 수 있어요'; end if;
  end if;
  insert into fl_pick(round, user_id, person_id, cost) values (r, u, pid, c);
  return fl_me();
end $function$;

-- 정산: 조 1위 100P 추가(5명 채운 팀이 3팀 이상인 조만, 스위치가 켜져 있을 때)
create or replace function public.fl_settle(r integer)
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare n int; cut int; x record; k text; amt int; c int := 0;
begin
  if now() < fl_starts(r + 1) then return 0; end if;
  if exists (select 1 from fl_honor where round = r) then return 0; end if;
  select count(*) into n from fl_rank(r);
  if n = 0 then return 0; end if;
  cut := greatest(1, ceil(n * 0.1)::int);
  for x in select * from fl_rank(r) order by rk loop
    k := case when x.rk = 1 then 'win' when x.rk <= cut then 'top' else 'finish' end;
    amt := case k when 'win' then 300 when 'top' then 150 else 30 end;
    insert into fl_honor(round, user_id, kind, rank, pts) values (r, x.user_id, k, x.rk, x.pts) on conflict do nothing;
    perform award(x.user_id, amt, '판타지 캐스팅 리그 라운드 ' || r || case k when 'win' then ' 우승' when 'top' then ' 상위 10%' else ' 완주' end, 'fl:' || r);
    c := c + 1;
  end loop;
  if _fl_on() then
    begin
      for x in with q as (select q0.user_id, q0.rk from fl_rank(r) q0),
                    j as (select m.pod_id, q.user_id, q.rk, count(*) over (partition by m.pod_id) n
                          from q join fl_pod_member m on m.round = r and m.user_id = q.user_id)
               select distinct on (j.pod_id) j.pod_id, j.user_id from j where j.n >= 3 order by j.pod_id, j.rk, j.user_id loop
        if award(x.user_id, 100, '판타지 캐스팅 리그 라운드 ' || r || ' 조 1위', 'flpod:' || r) > 0 then
          insert into notices(user_id, kind, body, link) values (x.user_id, 'league', '라운드 ' || r || ' 조 1위! 100P를 드렸어요', '#league');
        end if;
      end loop;
    exception when others then raise warning 'fl_settle pod: %', sqlerrm; -- 조 보상 문제로 라운드 정산(dc_round_tick)이 되돌려지지 않게
    end;
  end if;
  return c;
end $function$;

-- 내 조 화면 한 번에: 조원 순위, 이번 주 영입, 한 줄 대화, 주목 배우, 카드, 새 점수
create or replace function public.fl_pod_me() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); pid bigint; wk int := season_no(now()) - (4 * fl_round() - 4); ws timestamptz := season_starts(season_no(now()));
begin
  if not _fl_on() then return jsonb_build_object('on', false); end if;
  if u is null then return jsonb_build_object('on', true); end if;
  select pod_id into pid from fl_pod_member where round = r and user_id = u;
  return jsonb_build_object('on', true, 'round', r, 'week', wk, 'pod', pid,
    'spot', fl_spotlight(),
    'extra', fl_extra(u, r),
    'cards', coalesce((select jsonb_object_agg(kind, jsonb_build_object('season', season, 'now', season = season_no(now()))) from fl_card where round = r and user_id = u), '{}'::jsonb),
    'members', case when pid is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('nickname', p.nickname, 'me', m.user_id = u, 'pts', t.pts, 'full', t.full,
               'adds', coalesce((select jsonb_agg(pe.name order by k.added_at) from fl_pick k join people pe on pe.id = k.person_id
                                 where k.round = r and k.user_id = m.user_id and k.added_at >= ws), '[]'::jsonb))
             order by t.pts desc, p.nickname)
      from fl_pod_member m join profiles p on p.id = m.user_id
      cross join lateral (select (tj->>'pts')::int pts, (tj->>'full')::boolean full from (select fl_team(m.user_id, r) tj) z) t
      where m.pod_id = pid), '[]'::jsonb) end,
    'msgs', case when pid is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'nickname', x.nickname, 'body', x.body, 'at', x.created_at, 'me', x.user_id = u) order by x.created_at)
      from (select g.id, g.body, g.created_at, g.user_id, p.nickname from fl_pod_msg g join profiles p on p.id = g.user_id
            where g.pod_id = pid and not g.hidden order by g.created_at desc limit 30) x), '[]'::jsonb) end,
    'digest', (select digest_at from fl_week where season = season_no(now())));
end $$;

create or replace function public.fl_pod_say(p_body text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); pid bigint; b text := btrim(coalesce(p_body, ''));
begin
  if not _fl_on() then raise exception '지금은 조 대화를 쓸 수 없어요'; end if;
  if u is null then raise exception '로그인이 필요해요'; end if;
  select pod_id into pid from fl_pod_member where round = fl_round() and user_id = u;
  if pid is null then raise exception '배우를 한 명 이상 영입하면 조에 들어가요'; end if;
  if char_length(b) < 1 or char_length(b) > 120 then raise exception '한 줄은 120자까지예요'; end if;
  if (select count(*) from fl_pod_msg where user_id = u and created_at > now() - interval '1 day') >= 20 then raise exception '오늘은 더 쓸 수 없어요. 내일 다시 써 주세요'; end if;
  insert into fl_pod_msg(pod_id, user_id, body) values (pid, u, b);
  return fl_pod_me();
end $$;

create or replace function public.fl_pod_report(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); n int;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not exists (select 1 from fl_pod_msg g join fl_pod_member m on m.pod_id = g.pod_id and m.user_id = u where g.id = p_id) then raise exception '내 조의 글만 신고할 수 있어요'; end if;
  insert into fl_pod_report(msg_id, user_id) values (p_id, u) on conflict do nothing;
  select count(*) into n from fl_pod_report where msg_id = p_id;
  update fl_pod_msg set reports = n, hidden = hidden or n >= 3 where id = p_id;
  return jsonb_build_object('reports', n, 'hidden', n >= 3);
end $$;

create or replace function public.fl_card_use(p_kind text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4);
begin
  if not _fl_on() then raise exception '지금은 카드를 쓸 수 없어요'; end if;
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_kind not in ('rookie', 'wildcard') then raise exception '없는 카드예요'; end if;
  if p_kind = 'wildcard' and wk <= 1 then raise exception '1주차에는 영입이 자유로워요. 전원 교체 카드는 2주차부터 쓸 수 있어요'; end if;
  if not exists (select 1 from fl_pick where round = r and user_id = u) then raise exception '배우를 먼저 영입해 주세요'; end if;
  insert into fl_card(round, user_id, kind, season) values (r, u, p_kind, season_no(now())) on conflict do nothing;
  if not found then raise exception '이번 라운드에 이미 쓴 카드예요'; end if;
  return fl_pod_me();
end $$;

-- 일요일 밤 주간 하이라이트(사이트 안 알림). 한 주에 한 번
create or replace function public.fl_week_digest() returns int
language plpgsql security definer set search_path to 'public' as $$
declare s int := season_no(now()); r int := fl_round(); x record; c int := 0; ws timestamptz := season_starts(season_no(now())); sp jsonb;
begin
  if not _fl_on() then return 0; end if;
  sp := fl_spotlight(s);
  if exists (select 1 from fl_week where season = s and digest_at is not null) then return 0; end if;
  for x in
    select m.user_id, m.pod_id,
      rank() over (partition by m.pod_id order by (fl_team(m.user_id, r)->>'pts')::int desc) prk,
      count(*) over (partition by m.pod_id) pn,
      (select coalesce(sum(fl_pp(k.person_id, greatest(k.added_at, ws), least(coalesce(k.dropped_at, now()), now()))), 0)
         from fl_pick k where k.round = r and k.user_id = m.user_id and coalesce(k.dropped_at, now()) > ws) wpts
    from fl_pod_member m where m.round = r loop
    insert into notices(user_id, kind, body, link) values (x.user_id, 'league',
      '이번 주 리그 하이라이트: 내 배우들이 ' || x.wpts || '점을 모았어요. 조 ' || x.pn || '팀 중 ' || x.prk || '위' ||
      case when sp ? 'name' then '. 다음 주 주목 배우는 월요일에 공개돼요' else '' end, '#league');
    c := c + 1;
  end loop;
  update fl_week set digest_at = now() where season = s;
  return c;
end $$;

revoke all on function public._fl_pod_join(int, uuid) from public, anon, authenticated;
revoke all on function public.fl_pod_fill(int) from public, anon;
revoke all on function public.fl_week_digest() from public, anon, authenticated;
revoke all on function public._fl_signal_pts() from public, anon, authenticated;
revoke all on function public._fl_pick_pod() from public, anon, authenticated;
grant execute on function public.fl_pod_me() to authenticated;
revoke all on function public.fl_pod_me() from public, anon;
grant execute on function public.fl_pod_say(text) to authenticated;
grant execute on function public.fl_pod_report(bigint) to authenticated;
grant execute on function public.fl_card_use(text) to authenticated;
revoke all on function public.fl_spotlight(int) from public, anon;
grant execute on function public.fl_spotlight(int) to authenticated;
revoke all on function public.fl_extra(uuid, int) from public, anon, authenticated;
revoke all on function public._fl_on() from public, anon, authenticated;
revoke all on function public._fl_since() from public, anon, authenticated;
revoke all on function public.fl_league_set(boolean) from public, anon;

-- 일요일 21:07 KST(12:07 UTC) 주간 하이라이트, 월요일 00:03 KST(일요일 15:03 UTC) 주목 배우. 스위치가 꺼져 있으면 아무것도 안 함
select cron.schedule('dc-fl-weekly', '7 12 * * 0', 'select public.fl_week_digest()');
select cron.schedule('dc-fl-spot', '3 15 * * 0', 'select public.fl_spotlight()');
