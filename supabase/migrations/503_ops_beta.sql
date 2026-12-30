-- 503: 베타 운영툴(12/29 PT David "운영툴" 승인): 오늘 할 일, 글별 유입, 서버 상태 기록과 증설 제안 신호
-- 되돌리기 supabase/migrations/down/503_ops_beta.down.sql. 규칙 docs/rules/2026-12-30-ops-beta.md

-- 운영자 기기(통계에서 뺌). admin.html을 운영자로 열면 그 브라우저의 방문 번호가 들어감
create table if not exists public.ops_device (sid text primary key, user_id uuid, at timestamptz not null default now());
alter table public.ops_device enable row level security;
revoke all on public.ops_device from public, anon, authenticated;

create or replace function public.ops_device_mark(p_sid text) returns boolean
language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := op_check();
begin
  if p_sid is null or p_sid !~ '^[A-Za-z0-9_-]{8,40}$' or p_sid like 'qa\_%' then return false; end if;
  insert into ops_device(sid, user_id) values (p_sid, u) on conflict (sid) do nothing;
  return true;
end $f$;

-- 통계에서 뺄 방문 번호: 운영자 기기, 운영자와 테스트 계정이 쓴 기기, 시험 표시가 붙은 기기
create or replace function public._ops_own() returns table(sid text)
language sql stable security definer set search_path to 'public' as $f$
  select o.sid from ops_device o
  union select l.sid from device_link l join profiles p on p.id = l.user_id where p.is_admin or p.test_tag in ('qa','ops') or l.test_tag is not null
  union select e.sid from ux_events e join profiles p on p.id = e.user_id where p.is_admin or p.test_tag in ('qa','ops')
  union select d.sid from ux_device d where d.test_tag is not null
$f$;

-- 글별 유입: 온 사람, 고른 사람, 대기 신청, 가입, 다시 온 사람.
-- 사람은 방문 번호 기준. 대기 명단 승인 메일의 초대 코드로 다른 브라우저에서 들어오면 신청한 기기와 한 사람으로 이음(waitlist.code).
-- 신청 줄은 메일을 보낸 다음 날 지워지므로 그 뒤에는 코드에 남은 처음 온 글(invite_code.src '글 표시/배역')로 가입과 재방문만 더함(via, 온 사람 수에는 넣지 않음)
create or replace function public.ops_inflow(p_days integer default 14) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $f$
declare d int := least(greatest(coalesce(p_days, 14), 1), 90); since timestamptz; res jsonb;
begin
  perform op_check();
  since := ((now() at time zone 'Asia/Seoul')::date - (d - 1))::timestamp at time zone 'Asia/Seoul';
  with wl as (select w.sid, w.created_at, to_jsonb(w)->>'code' code from waitlist w where w.sid is not null and w.test_tag is null),
  own as materialized (select sid from _ops_own()),
  alias as (select distinct on (g.sid) g.sid, wl.sid to_sid from invite_gate_use g join wl on wl.code = g.code where g.sid <> wl.sid order by g.sid, wl.created_at),
  raw as materialized (
    select coalesce(a.to_sid, e.sid) who, e.sid, e.user_id, e.kind, e.meta, e.created_at at
    from ux_events e left join alias a on a.sid = e.sid
    where e.created_at >= since and e.test_tag is null and e.sid !~ '^qa_'
      and not exists (select 1 from own o where o.sid = e.sid)),
  dev as (select coalesce(a.to_sid, v.sid) who, min(v.first_at) first_at, bool_or(v.lang ilike 'ko%') ko
    from ux_device v left join alias a on a.sid = v.sid where v.last_at >= since group by 1),
  -- 자동 접속으로 보임: 한국어 기기가 아니고, 고르지도 누르지도 않고 3초 안에 끝난 방문(SNS가 링크를 미리 열어 보는 것)
  per as materialized (
    select r.who, min(r.at) t0, (not coalesce(bool_or(v.ko), true)
        and max(r.at) - min(r.at) < interval '3 seconds'
        and not bool_or(r.kind in ('guest_vote','vote_done','share_result','gate_pass','wait_join'))) bot,
      min(v.first_at) first_at
    from raw r left join dev v on v.who = r.who group by r.who),
  land as (select who, meta->>'s' src, min(at) t0 from raw where kind = 'share_land' and meta->>'s' ~ '^sns-' group by 1, 2),
  codes as (select distinct on (p.who) p.who, split_part(to_jsonb(ic)->>'src', '/', 1) src, p.t0
    from per p join invite_gate_use g on g.sid = p.who join invite_code ic on ic.code = g.code
    where to_jsonb(ic)->>'src' ~ '^sns-' and not exists (select 1 from land l where l.who = p.who) order by p.who, g.at),
  other as (
    select p.who, p.t0,
      case when exists (select 1 from invite_gate_use g where g.sid = p.who) then 'invite'
        when (select r.meta->>'s' from raw r where r.who = p.who and r.kind = 'share_land' order by r.at limit 1) is not null then 'share'
        else coalesce((select r.meta->>'src' from raw r where r.who = p.who and r.kind = 'app_open' order by r.at limit 1), 'direct') end src
    from per p where not exists (select 1 from land l where l.who = p.who) and not exists (select 1 from codes c where c.who = p.who) and coalesce(p.first_at, p.t0) >= since),
  touch as (select who, src, t0, false via from land union all select who, src, t0, false from other union all select who, src, t0, true from codes),
  st as materialized (
    select t.who, t.src, t.t0, t.via, p.bot and not t.via bot,
      exists (select 1 from raw r where r.who = t.who and r.at >= t.t0 and not t.via and r.kind in ('guest_vote','vote_done','share_result')) voted,
      (exists (select 1 from wl where wl.sid = t.who and wl.created_at >= t.t0 - interval '1 minute')
        or exists (select 1 from raw r where r.who = t.who and r.kind = 'wait_join' and r.at >= t.t0)) wait,
      exists (select 1 from raw r join profiles q on q.id = r.user_id where r.who = t.who and q.created_at >= t.t0 - interval '1 minute' and _acct_saved(q.id)) joined,
      exists (select 1 from raw r where r.who = t.who and r.at > t.t0 + interval '6 hours'
        and (r.at at time zone 'Asia/Seoul')::date > (t.t0 at time zone 'Asia/Seoul')::date) back,
      (t.t0 at time zone 'Asia/Seoul')::date < (now() at time zone 'Asia/Seoul')::date elig
    from touch t join per p on p.who = t.who),
  one as (select who, min(t0) t0, bool_or(voted) voted, bool_or(wait) wait, bool_or(joined) joined, bool_or(back) back, bool_or(elig) elig, bool_and(bot) bot, bool_and(via) via from st group by who),
  agg as (select src, count(*) filter (where not bot and not via) n, count(*) filter (where bot) bot, count(*) filter (where voted) vote, count(*) filter (where wait) wait,
      count(*) filter (where joined) as join_, count(*) filter (where back) back, count(*) filter (where elig and not bot and not via) elig, max(t0) last from st group by src),
  posts as (select 'sns-' || case s.channel when 'threads' then 'th' when 'instagram' then 'ig' else 'x' end || '-' || s.id skey, s.* from sns_post s)
  select jsonb_build_object('days', d, 'at', now(),
    'total', (select jsonb_build_object('n', count(*) filter (where not bot and not via), 'bot', count(*) filter (where bot), 'vote', count(*) filter (where voted), 'wait', count(*) filter (where wait),
      'join', count(*) filter (where joined), 'back', count(*) filter (where back), 'elig', count(*) filter (where elig and not bot and not via)) from one),
    'rows', (select coalesce(jsonb_agg(jsonb_build_object('src', coalesce(a.src, p.skey), 'n', coalesce(a.n, 0), 'bot', coalesce(a.bot, 0), 'vote', coalesce(a.vote, 0), 'wait', coalesce(a.wait, 0),
        'join', coalesce(a.join_, 0), 'back', coalesce(a.back, 0), 'elig', coalesce(a.elig, 0), 'last', a.last,
        'title', p.title, 'ch', p.channel, 'at', p.posted_at, 'url', p.url, 'gone', p.status is not null and p.status <> 'posted') order by p.posted_at desc nulls last, a.n desc nulls last), '[]'::jsonb)
      from agg a full join (select * from posts where status = 'posted' and posted_at >= since or skey in (select agg.src from agg)) p on p.skey = a.src),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('d', to_char(g, 'MM-DD'),
        'n', (select count(*) from one o where not o.bot and not o.via and (o.t0 at time zone 'Asia/Seoul')::date = g::date),
        'v', (select count(*) from one o where o.voted and (o.t0 at time zone 'Asia/Seoul')::date = g::date),
        'j', (select count(*) from one o where o.joined and (o.t0 at time zone 'Asia/Seoul')::date = g::date)) order by g), '[]'::jsonb)
      from generate_series((now() at time zone 'Asia/Seoul')::date - (d - 1), (now() at time zone 'Asia/Seoul')::date, interval '1 day') g)) into res;
  return res;
end $f$;

-- 오늘 할 일: 승인할 것, 신고와 오류의 수와 가장 오래 기다린 시각. 대기 명단 수는 화면이 admin_waitlist()에서 읽음
create or replace function public.ops_today() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $f$
begin
  perform op_check();
  return jsonb_build_object('at', now(),
    'sns', (select jsonb_build_object('n', count(*), 'old', min(created_at)) from sns_post where status = 'failed' or status = 'draft' and _sns_ready(need) and coalesce(expires_at, 'infinity') > now()),
    'auto', (select jsonb_build_object('n', count(*), 'old', min(created_at)) from topics where auto->>'status' = 'pending'),
    'fad', (select jsonb_build_object('n', count(*), 'old', min(created_at)) from ad_creative where status in ('ai_wait','admin_wait')),
    'cast', (select jsonb_build_object('n', count(*), 'old', min(c.created_at)) from verify_case c where c.kind = 'cast' and (c.state = 'hold' or c.state <> 'done' and c.runs >= 3 and (c.doubt or c.created_at < now() - interval '14 days'))
      and exists (select 1 from cast_signal s where s.topic_id = c.topic_id and cs_norm(s.name) = cs_norm(c.name) and s.status = 'new' and s.stage = 'confirmed')),
    'event', (select jsonb_build_object('n', count(*), 'old', min(c.created_at)) from verify_case c join pm_market m on m.id = c.mid where c.kind = 'ev' and m.status = 'open' and c.state <> 'done' and (c.state = 'hold' or m.resolve_at < now() - interval '2 days')),
    'ext', (select jsonb_build_object('n', count(*), 'old', min(found_at)) from ext_cand where status = 'pending'),
    'nw', (select jsonb_build_object('n', count(*), 'old', min(pub)) from news_item where not hidden and pub > now() - interval '30 days' and _news_need(names_ck)),
    'post', (select jsonb_build_object('n', count(*), 'old', min(l)) from (select (select min(r.at) from post_report r where r.kind = h.kind and r.ref = h.ref) l from post_hide h where h.status in ('open','hidden')) z),
    'att', (select jsonb_build_object('n', count(*), 'old', min(created_at)) from forum_att where st = 'review'),
    'fanart', (select jsonb_build_object('n', count(*), 'old', min(created_at)) from fan_art where status = 'live' and reports > 0),
    'bug', (select jsonb_build_object('n', count(*), 'old', min(at)) from bug_report where not done),
    'health', (select jsonb_build_object('n', count(distinct fn), 'old', min(at)) from health_log where at > now() - interval '1 day' and fn not like 'ai:%'),
    'cf', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'txt', txt, 'n', reports)), '[]'::jsonb) from (select id, txt, reports from cf_copy where not hidden and reports > 0 order by reports desc limit 20) z));
end $f$;

create or replace function public.ops_cf_set(p_id bigint, p_hide boolean) returns void
language plpgsql security definer set search_path to 'public' as $f$
begin
  perform op_check();
  if p_hide then update cf_copy set hidden = true where id = p_id; else update cf_copy set reports = 0 where id = p_id; end if;
end $f$;

-- 서버 상태: 10분마다 한 줄(_job_fill). CPU와 메모리는 Edge Function opsload가 뒤이어 채움
create table if not exists public.ops_load (
  at timestamptz primary key default now(), act5 int, act5_real int, burst10 int, conns int, running int,
  calls bigint, ms numeric, calls_d bigint, mean_ms numeric, db_mb int, cpu numeric, mem_free numeric, sys jsonb);
alter table public.ops_load enable row level security;
revoke all on public.ops_load from public, anon, authenticated;

-- 증설 판단(지난 24시간). 진짜 방문자가 셋 이상이던 10분 가운데 느리거나(평균 0.4초) CPU가 70%를 넘은 것이 세 번, 또는 10초에 10명 넘게 새로 들어오면 up.
-- 12/21 시험에서 10초에 10명까지 정상이고 20명은 느렸던 것이 기준
create or replace function public._ops_load_state() returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  with s as (select *, act5_real >= 3 and (coalesce(cpu, 0) >= 70 or coalesce(mean_ms, 0) >= 400 and calls_d >= 50) hard from ops_load where at > now() - interval '24 hours'),
  a as (select count(*) n, max(act5_real) peak, max(burst10) burst, max(cpu) cpu, round(avg(cpu), 1) cpu_avg, min(mem_free) mem, count(*) filter (where hard) hard,
    round(sum(mean_ms * calls_d) / nullif(sum(calls_d) filter (where mean_ms is not null), 0)) mean_ms, max(conns) conns, max(at) last, max(db_mb) db_mb from s)
  select to_jsonb(a) || jsonb_build_object('level', case when n = 0 or last < now() - interval '40 minutes' then 'none'
    when hard >= 3 or burst >= 10 then 'up' when hard >= 1 or burst >= 6 or peak >= 15 then 'watch' else 'ok' end) from a
$f$;

create or replace function public.ops_load_sample() returns void
language plpgsql security definer set search_path to 'public', 'extensions' as $f$
declare t timestamptz := now(); p ops_load; c bigint; m numeric; st jsonb;
begin
  select * into p from ops_load order by at desc limit 1;
  if p.at > t - interval '5 minutes' then return; end if;
  -- 화면이 부른 것만(예약 작업과 운영 함수는 service_role, postgres라 빠짐)
  select sum(q.calls), sum(q.total_exec_time) into c, m from pg_stat_statements(false) q where q.userid in ('anon'::regrole, 'authenticated'::regrole);
  insert into ops_load(at, act5, act5_real, burst10, conns, running, calls, ms, calls_d, mean_ms, db_mb)
  select t,
    (select count(distinct sid) from ux_events where created_at > t - interval '5 minutes'),
    (select count(distinct sid) from ux_events where created_at > t - interval '5 minutes' and test_tag is null),
    (select coalesce(max(n), 0) from (select count(distinct sid) n from ux_events where created_at > t - interval '10 minutes' and test_tag is null and kind = 'app_open' group by floor(extract(epoch from created_at) / 10)) z),
    (select count(*) from pg_stat_activity where usename = 'authenticator'),
    (select count(*) from pg_stat_activity where usename = 'authenticator' and state = 'active'),
    c, m, case when c >= p.calls then c - p.calls end, case when c > p.calls and m >= p.ms then round((m - p.ms) / (c - p.calls), 1) end,
    (pg_database_size(current_database()) / 1048576)::int;
  delete from ops_load where at < t - interval '90 days';
  perform _cron_call('opsload', '{}'::jsonb, 20000);
  st := _ops_load_state();
  if st->>'level' = 'up' and not exists (select 1 from notices where kind = 'opsload' and created_at > now() - interval '3 days') then
    insert into notices(user_id, kind, body, link) select id, 'opsload', '서버를 한 단계 올릴 때가 됐어요. 지난 하루 5분 최대 ' || coalesce(st->>'peak', '0') || '명, 10초에 새로 온 사람 최대 ' || coalesce(st->>'burst', '0') || '명, CPU 최대 ' || coalesce(st->>'cpu', '?') || '%', 'admin.html' from profiles where is_admin;
  end if;
end $f$;

-- opsload가 부름(서버 전용): 누적 값의 차이로 지난 10분 평균 CPU를 구함
create or replace function public.ops_load_sys(p jsonb) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare cur ops_load; prv ops_load; dt numeric; di numeric;
begin
  select * into cur from ops_load order by at desc limit 1;
  if cur.at is null or cur.at < now() - interval '5 minutes' then return; end if;
  select * into prv from ops_load where at < cur.at and sys ? 'cpu_total' order by at desc limit 1;
  dt := (p->>'cpu_total')::numeric - (prv.sys->>'cpu_total')::numeric; di := (p->>'cpu_idle')::numeric - (prv.sys->>'cpu_idle')::numeric;
  update ops_load set sys = p, cpu = case when dt > 0 and di >= 0 then round(100 * (1 - least(di / dt, 1)), 1) end,
    mem_free = case when (p->>'mem_total')::numeric > 0 then round(100 * (p->>'mem_avail')::numeric / (p->>'mem_total')::numeric, 1) end
  where at = cur.at;
end $f$;

create or replace function public.ops_load_view() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $f$
begin
  perform op_check();
  return jsonb_build_object('state', _ops_load_state(),
    'week', (select coalesce(jsonb_agg(x order by x->>'d'), '[]'::jsonb) from (select jsonb_build_object('d', to_char(at at time zone 'Asia/Seoul', 'MM-DD'), 'peak', max(act5_real), 'burst', max(burst10), 'cpu', max(cpu), 'ms', round(sum(mean_ms * calls_d) / nullif(sum(calls_d) filter (where mean_ms is not null), 0))) x
      from ops_load where at > now() - interval '7 days' group by to_char(at at time zone 'Asia/Seoul', 'MM-DD')) z));
end $f$;

revoke execute on function public._ops_own(), public._ops_load_state(), public.ops_load_sample(), public.ops_load_sys(jsonb) from public, anon, authenticated;
grant execute on function public.ops_load_sys(jsonb) to service_role;
revoke execute on function public.ops_device_mark(text), public.ops_inflow(integer), public.ops_today(), public.ops_cf_set(bigint, boolean), public.ops_load_view() from public, anon;
grant execute on function public.ops_device_mark(text), public.ops_inflow(integer), public.ops_today(), public.ops_cf_set(bigint, boolean), public.ops_load_view() to authenticated;

-- 10분 묶음 맨 앞에 조각 하나. 서버에 지금 있는 정의에 한 줄만 끼움
do $do$
declare s text := pg_get_functiondef('public._job_fill(integer)'::regprocedure); k text := 'begin
  perform _job_try(''rolecard''';
begin
  if position('ops_load_sample' in s) > 0 then return; end if;
  if position(k in s) = 0 then raise exception '_job_fill 정의가 예상과 다름'; end if;
  execute replace(s, k, 'begin
  perform _job_try(''load'', ''select public.ops_load_sample()'');
  perform _job_try(''rolecard''');
end $do$;
