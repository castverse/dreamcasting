-- 배우 화력 시세판(11/28): 날마다 배우 화력 점수와 순위를 기록하고, 오르내린 이유가 될 만한 소식을 모음
-- 화력 = 팬 수 x 5 + 후보로 받은 표(기존 fan_board와 같은 식)
-- fire_daily: 하루 끝(한국 시간) 기준 누적 점수와 순위. fire_board를 부를 때 오늘 값을 30분마다 다시 계산(별도 예약 작업 없음)
-- fire_event: 오르내림의 이유 후보
--   cand  새 배역 후보에 오름
--   fans  하루 새 팬 2명 이상
--   surge 하루 표가 3표 이상이면서 지난 7일 하루 평균의 2배 이상
--   rally 한 회원이 7일 안에 초대한 새 회원 2명 이상이 같은 날 이 배우에게 표를 줌(누구인지는 남기지 않고, 초대한 사람이 캐스팅 덕후 등급 이상인지만)
--   news  외부 뉴스(Edge Function firenews가 Google News에서 모음)

create table if not exists public.fire_daily(
  day date not null, person_id bigint not null, score int not null, fans int not null, votes int not null, rank int not null,
  primary key (day, person_id));
create index if not exists fire_daily_p on public.fire_daily(person_id, day);
alter table public.fire_daily enable row level security;

create table if not exists public.fire_event(
  id bigserial primary key, person_id bigint not null, day date not null, kind text not null check (kind in ('cand','fans','surge','rally','news')),
  title text not null, detail jsonb not null default '{}', url text, src text, at timestamptz not null default now(),
  unique (person_id, day, kind, title));
create index if not exists fire_event_p on public.fire_event(person_id, day desc);
alter table public.fire_event enable row level security;

create table if not exists public.fire_news_at(person_id bigint primary key, at timestamptz not null default now());
alter table public.fire_news_at enable row level security;

create or replace function public.fire_snapshot(d date) returns int
language plpgsql security definer set search_path = public as $$
declare e timestamptz := ((d + 1)::timestamp at time zone 'Asia/Seoul'); n int;
begin
  delete from fire_daily where day = d;
  insert into fire_daily(day, person_id, score, fans, votes, rank)
  select d, id, fans * 5 + votes, fans, votes, row_number() over (order by fans * 5 + votes desc, name)
  from (
    select p.id, p.name,
      greatest(0, coalesce(p.fans,0) - (select count(*) from fan_follows f where f.person_id = p.id and f.created_at >= e))::int fans,
      (select coalesce(sum(v.weight),0) from votes v join candidates c on c.id = v.candidate_id where c.person_id = p.id and v.created_at < e)::int votes
    from people p where exists (select 1 from candidates c where c.person_id = p.id and c.created_at < e)) z;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.fire_events_day(d date) returns int
language plpgsql security definer set search_path = public as $$
declare s timestamptz := (d::timestamp at time zone 'Asia/Seoul'); e timestamptz := ((d + 1)::timestamp at time zone 'Asia/Seoul'); n int := 0; k int;
begin
  insert into fire_event(person_id, day, kind, title, detail)
  select c.person_id, d, 'cand', format('《%s》 %s 역 후보에 올랐어요', t.title, regexp_replace(ro.ch, '\s*\(.*\)$', '')), jsonb_build_object('tid', t.id)
  from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
  where c.person_id is not null and c.created_at >= s and c.created_at < e and coalesce(t.opens_at, now()) <= now()
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into fire_event(person_id, day, kind, title, detail)
  select person_id, d, 'fans', format('새 팬 %s명이 팬 채널에 들어왔어요', count(*)), jsonb_build_object('n', count(*))
  from fan_follows where created_at >= s and created_at < e group by person_id having count(*) >= 2
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into fire_event(person_id, day, kind, title, detail)
  select x.pid, d, 'surge', format('하루에 %s표가 몰렸어요. 평소의 %s배', x.today, greatest(2, round(x.today / greatest(x.avg7, 1))::int)), jsonb_build_object('n', x.today)
  from (select c.person_id pid,
          count(*) filter (where v.created_at >= s and v.created_at < e) today,
          count(*) filter (where v.created_at >= s - interval '7 days' and v.created_at < s) / 7.0 avg7
        from votes v join candidates c on c.id = v.candidate_id where c.person_id is not null and v.created_at >= s - interval '7 days' and v.created_at < e
        group by c.person_id) x
  where x.today >= 3 and x.today >= 2 * x.avg7
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;

  insert into fire_event(person_id, day, kind, title, detail)
  select y.pid, d, 'rally',
    case when y.high then format('높은 등급 회원 한 명이 초대한 새 회원 %s명이 하루에 표를 몰아줬어요', y.n)
         else format('한 회원이 초대한 새 회원 %s명이 하루에 표를 몰아줬어요', y.n) end,
    jsonb_build_object('n', y.n, 'high', y.high)
  from (select c.person_id pid, iu.inviter, count(distinct v.user_id) n, bool_or(coalesce(pr.fame,0) >= 300) high
        from votes v join candidates c on c.id = v.candidate_id join invite_use iu on iu.user_id = v.user_id
        left join profiles pr on pr.id = iu.inviter
        where c.person_id is not null and v.created_at >= s and v.created_at < e and iu.inviter is not null
          and iu.redeemed_at > v.created_at - interval '7 days'
        group by c.person_id, iu.inviter having count(distinct v.user_id) >= 2) y
  on conflict do nothing;
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;

-- 오늘 값이 30분 넘게 묵었으면 다시 계산
create or replace function public.fire_refresh() returns void
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; last timestamptz;
begin
  select (v->>'at')::timestamptz into last from app_config where app_config.k = 'fire_at';
  if last is not null and last > now() - interval '30 minutes' and exists (select 1 from fire_daily where day = d) then return; end if;
  insert into app_config(k, v) values ('fire_at', jsonb_build_object('at', now())) on conflict (k) do update set v = excluded.v;
  if not exists (select 1 from fire_daily where day = d - 1) then perform fire_snapshot(d - 1); perform fire_events_day(d - 1); end if;
  perform fire_snapshot(d); perform fire_events_day(d);
end $$;

-- 시세판: 순위, 어제 대비 순위 변화, 7일 점수 변화율, 14일 점수 흐름, 최근 3일 이유 한 줄
create or replace function public.fire_board(lim int default 30) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; r jsonb;
begin
  perform fire_refresh();
  select coalesce(jsonb_agg(x order by (x->>'rank')::int), '[]') into r from (
    select jsonb_build_object('id', f.person_id, 'name', p.name, 'score', f.score, 'fans', f.fans, 'votes', f.votes, 'rank', f.rank,
      'd1', (select y.rank from fire_daily y where y.person_id = f.person_id and y.day = d - 1) - f.rank,
      's7', (select y.score from fire_daily y where y.person_id = f.person_id and y.day = d - 7),
      's1', (select y.score from fire_daily y where y.person_id = f.person_id and y.day = d - 1),
      'spark', (select jsonb_agg(z.score order by z.day) from fire_daily z where z.person_id = f.person_id and z.day > d - 14),
      'ev', (select jsonb_build_object('kind', ev.kind, 'title', ev.title, 'day', ev.day) from fire_event ev where ev.person_id = f.person_id and ev.day > d - 3
             order by ev.day desc, case ev.kind when 'rally' then 0 when 'surge' then 1 when 'news' then 2 when 'cand' then 3 else 4 end limit 1)) x
    from fire_daily f join people p on p.id = f.person_id where f.day = d order by f.rank limit least(greatest(lim, 1), 100)) q;
  return r;
end $$;
grant execute on function public.fire_board(int) to anon, authenticated;

-- 배우 하나: 30일 점수와 순위 흐름, 그 사이 이유 목록
create or replace function public.fire_detail(pid bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'series', coalesce((select jsonb_agg(jsonb_build_array(day, score, rank) order by day) from fire_daily where person_id = pid and day > (now() at time zone 'Asia/Seoul')::date - 30), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'kind', kind, 'title', title, 'url', url, 'src', src, 'detail', detail) order by day desc, id desc)
                        from (select * from fire_event where person_id = pid and day > (now() at time zone 'Asia/Seoul')::date - 30 order by day desc, id desc limit 40) e), '[]'),
    'news_at', (select at from fire_news_at where person_id = pid)) $$;
grant execute on function public.fire_detail(bigint) to anon, authenticated;

-- 처음 한 번: 첫 표가 들어온 날부터 오늘까지 채움
do $$ declare d date := (select min(created_at at time zone 'Asia/Seoul')::date from votes); t date := (now() at time zone 'Asia/Seoul')::date;
begin
  if d is null then return; end if;
  while d <= t loop perform fire_snapshot(d); perform fire_events_day(d); d := d + 1; end loop;
  insert into app_config(k, v) values ('fire_at', jsonb_build_object('at', now())) on conflict (k) do update set v = excluded.v;
end $$;

-- 광장 신호: 최근 7일 결집, 표 급증, 팬 유입 소식(배우 탭 위 흐르는 줄)
create or replace function public.fire_signals(lim int default 8) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', e.person_id, 'name', p.name, 'kind', e.kind, 'title', e.title, 'day', e.day) order by e.day desc, e.id desc), '[]')
  from (select * from fire_event where kind in ('rally','surge','fans') and day > (now() at time zone 'Asia/Seoul')::date - 7 order by day desc, case kind when 'rally' then 0 when 'surge' then 1 else 2 end, id desc limit least(lim, 20)) e
  join people p on p.id = e.person_id $$;
grant execute on function public.fire_signals(int) to anon, authenticated;

-- 뉴스 링크도 go를 거쳐 클릭을 기록하도록 허용 도메인 등록
insert into partners(id, name, kind, domains, utm, active) values ('gnews', 'Google 뉴스(배우 화력 소식)', 'info', array['news.google.com'], false, true) on conflict (id) do nothing;
