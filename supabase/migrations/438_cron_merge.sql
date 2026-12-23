-- 438 예약 작업 통폐합(12/23 David 승인). 규칙은 docs/rules/2026-12-23-cron-merge.md
-- 옛 작업은 지우지 않고 active=false로 꺼 둠. 접속 값은 이 파일에 적지 않음(지금 작업에서 ops_secret으로 옮김)

-- 0. 지금 목록을 통째로 저장
create table if not exists backup.cron_job_20261223 as select * from cron.job;
revoke all on backup.cron_job_20261223 from public, anon, authenticated;

-- 1. 부르는 방법을 한 곳으로. 예전에는 여러 함수가 다른 작업의 명령에서 접속 값을 꺼내 써서 그 작업을 지우면 함께 멈췄음
insert into public.ops_secret(k, v)
select 'anon_jwt', substring(command from 'Bearer ([A-Za-z0-9._-]+)') from cron.job where jobname = 'dc-recommend-w0'
on conflict (k) do nothing;

create or replace function public._cron_call(p_fn text, p_body jsonb default '{}'::jsonb, p_ms integer default 150000) returns bigint
language plpgsql security definer set search_path to 'public' as $$
declare a text; b text; id bigint;
begin
  if p_fn !~ '^[a-z0-9_-]+$' then raise exception 'bad function name'; end if;
  select v into a from ops_secret where k = 'anon_jwt';
  select v into b from ops_secret where k = 'buddy_wake';
  if a is null or b is null then raise exception '접속 값이 없음(ops_secret anon_jwt, buddy_wake)'; end if;
  select net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/' || p_fn,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || a, 'x-buddy-key', b),
    body := coalesce(p_body, '{}'::jsonb), timeout_milliseconds := p_ms) into id;
  return id;
end $$;

-- 묶음 안의 한 단계가 실패해도 다음 단계를 막지 않게. 실패는 health_log에 남기고 매일 서버 점검 알림에 들어감
create or replace function public._job_try(p_name text, p_sql text) returns boolean
language plpgsql security definer set search_path to 'public' as $$
begin
  execute p_sql; return true;
exception when others then
  insert into health_log(fn, err) values ('job:' || p_name, left(sqlerrm, 500)); return false;
end $$;

create or replace function public._buddy_wake() returns void
language plpgsql security definer set search_path to 'public' as $$ begin perform _cron_call('buddy'); end $$;

create or replace function public._rolecard_wake() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not exists(select 1 from roles r where r.stage in ('dream','rumor') and role_open(r.id) and not exists(select 1 from role_card k where k.role_id = r.id and k.sig = _role_sig(r.id)) limit 1) then return; end if;
  perform _cron_call('rolecard');
end $$;

create or replace function public.ott_draft_kick() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare tl text[] := ott_draft_todo();
begin
  if coalesce(array_length(tl,1),0) = 0 then return jsonb_build_object('titles', 0); end if;
  perform _cron_call('autogen', jsonb_build_object('titles', to_jsonb(tl), 'src', 'netflix', 'n', 5), 140000);
  return jsonb_build_object('titles', array_length(tl,1), 'list', to_jsonb(tl));
end $$;

create or replace function public.film_refresh_kick(n integer default 10) returns integer
language plpgsql security definer set search_path to 'public' as $$
declare k int := 0; r record;
begin
  for r in
    with pool as (
      select p.id, p.profile_at,
        (select max(coalesce(s.pub, s.created_at)) from cast_signal s where s.stage = 'confirmed' and coalesce(s.status, '') <> 'rejected' and (s.person_id = p.id or (s.person_id is null and s.name = p.name))) cs_at,
        exists (select 1 from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
                where c.person_id = p.id and c.in_set and t.closed_at is null) live,
        coalesce(p.fans, 0) fans
      from people p
      where p.died is null and p.tmdb_id is not null
    )
    select id from pool
    where (live or fans > 0 or cs_at > now() - interval '60 days')
      and (profile_at is null or profile_at < now() - interval '7 days')
    order by (cs_at is not null and (profile_at is null or cs_at > profile_at)) desc, live desc, fans desc, profile_at nulls first
    limit greatest(1, least(n, 30))
  loop
    perform _cron_call('meta', jsonb_build_object('person', r.id), 60000);
    k := k + 1;
  end loop;
  return k;
end $$;

-- 2. 고장: 유튜브 촉이 정산되지 않던 것. 정산에는 두 작품 모두 정산 하루 전 뒤에 잰 조회수가 필요한데 6일에 한 번만 쟀음
create or replace function public.yt_targets(n integer default 40) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with bet as (
    select x.k, w.title, w.lang, case when split_part(x.k, ':', 1) = 'movie' then '영화' else '드라마' end med, min(x.due) due
    from (select m.ref->>'ka' k, m.resolve_at due from pm_market m where m.kind = 'yt' and m.status = 'open' and m.resolve_at <= now() + interval '1 day'
          union all select m.ref->>'kb', m.resolve_at from pm_market m where m.kind = 'yt' and m.status = 'open' and m.resolve_at <= now() + interval '1 day') x
    join ip_work w on w.key = x.k left join yt_signal y on y.key = x.k
    where y.at is null or y.at < x.due - interval '1 day' group by 1, 2, 3, 4),
  open_t as (
    select distinct on (x.k) x.k, w.title, w.lang, case when split_part(x.k, ':', 1) = 'movie' then '영화' else '드라마' end med, 0::bigint pri
    from (select (case when t.work->>'kind' = '영화' then 'movie:' else 'tv:' end) || (t.work->>'tmdb_id') k from topics t
          where t.closed_at is null and t.cat in ('k2','us2k','k2us','k2cn','k2jp','jp2k','k2tw','k2hk') and t.work->>'tmdb_id' is not null) x
    join ip_work w on w.key = x.k),
  pool as (
    select w.key k, w.title, w.lang, case when split_part(w.key, ':', 1) = 'movie' then '영화' else '드라마' end med,
      1 + row_number() over (partition by (w.lang = 'ko') order by w.pop desc nulls last) pri
    from ip_work w where w.year <= 2016 and not (coalesce(w.genres,'{}') && array['리얼리티','토크','뉴스','다큐멘터리','키즈','애니메이션','Reality','Talk','News','Documentary','Kids','Animation']) and w.grp && array['kr_classic','us_tv','us_film','netflix_tv','ott_tv']
      and not exists(select 1 from topics t where t.auto->>'key' = w.key or t.work->>'tmdb_id' = split_part(w.key, ':', 2))),
  allk as (
    select k, title, lang, med, -1::bigint pri from bet
    union all
    select a.* from (select * from open_t union all select * from pool) a left join yt_signal y on y.key = a.k
    where (y.at is null or y.at < now() - interval '6 days') and not exists (select 1 from bet b where b.k = a.k))
  select coalesce(jsonb_agg(jsonb_build_object('key', a.k, 'title', a.title, 'lang', a.lang, 'med', a.med) order by a.pri), '[]'::jsonb)
  from (select * from allk order by pri limit greatest(1, least(n, 90))) a
$$;

-- 3. 고장: 화제성 촉에 걸린 배우가 신호 수집에서 빠지던 것. 대상을 한 함수가 정함(ingest signals가 부름)
create or replace function public.signal_targets() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with ids as (
    select coalesce(c.person_id, cp.person_id) id from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id left join cast_pool cp on cp.id = c.pool_id
      where c.in_set and t.closed_at is null and coalesce(t.auto->>'status', '') <> 'excluded'
    union select (m.ref->>'pa')::bigint from pm_market m where m.kind = 'hx' and m.status = 'open'
    union select (m.ref->>'pb')::bigint from pm_market m where m.kind = 'hx' and m.status = 'open'
    union select id from people where fans > 0
    union select person_id from fl_pick where dropped_at is null)
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'tmdb_id', p.tmdb_id, 'qid', p.qid) order by p.id), '[]'::jsonb)
  from people p join ids on ids.id = p.id where p.merged_into is null
$$;

-- 4. 묶음 작업. 몇 분 간격으로 불리고, 지금 분으로 몇 번째 조각인지 정함(상태를 따로 저장하지 않음)
create or replace function public._job_slot(p_start_hour int, p_start_min int, p_step int) returns int
language sql stable set search_path to 'public' as $$
  select floor(((extract(hour from now() at time zone 'UTC') - p_start_hour) * 60 + extract(minute from now() at time zone 'UTC') - p_start_min) / p_step)::int
$$;

-- 매월 2일: 작품 목록 6개, 게임 2개, 한국 작품 자료 3개(배우는 두 번), 가나다 분류 묻기와 받기
create or replace function public._job_monthly(p int default _job_slot(17, 4, 10)) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  case p
    when 0 then perform _cron_call('ipsync', '{"grp":"us_film"}');
    when 1 then perform _cron_call('ipsync', '{"grp":"us_tv"}');
    when 2 then perform _cron_call('ipsync', '{"grp":"netflix_tv"}');
    when 3 then perform _cron_call('ipsync', '{"grp":"netflix_film"}');
    when 4 then perform _cron_call('ipsync', '{"grp":"ott_tv"}');
    when 5 then perform _cron_call('ipsync', '{"grp":"biopic"}');
    when 6 then perform _cron_call('igdb', '{"link":true}');
    when 8 then perform _cron_call('igdb', '{"chars":true}');
    when 10 then perform arc_kr_kick('tv');
    when 11 then perform arc_kr_kick('movie');
    when 12, 13 then perform arc_kr_kick('people');
    when 15 then perform arc_sort_ask();
    when 16, 18 then perform arc_sort_take();
    else null;
  end case;
end $$;

-- 매주 일요일: 열린 판을 모두 보고 후보가 5명 아래인 배역만 채움. 지금 후보와 숨긴 후보는 건드리지 않음(recommend fill)
create or replace function public._job_cands(p int default _job_slot(17, 2, 4)) returns int
language plpgsql security definer set search_path to 'public' as $$
declare r record; n int := 0;
begin
  -- 열린 판을 30조각으로 나눔(한 조각에 보통 2판. recommend는 한꺼번에 3개 넘게 부르면 자원 한도에 걸림)
  for r in
    with o as (select t.id, row_number() over (order by t.id) - 1 k from topics t where topic_open(t.id))
    select o.id, jsonb_agg(x.id) rids from o join lateral (
      select ro.id from roles ro left join candidates c on c.role_id = ro.id and c.in_set
      where ro.topic_id = o.id and ro.slot is not null and ro.stage in ('dream','rumor') group by ro.id having count(c.id) < 5) x on true
    where o.k % 30 = p group by o.id
  loop
    perform _cron_call('recommend', jsonb_build_object('tid', r.id, 'limit', 1, 'rids', r.rids, 'fill', true)); n := n + 1;
  end loop;
  return n;
end $$;

-- 매일: 화제성 신호를 판 6개씩 모두 모으고 마지막 조각에서 점수
create or replace function public._job_buzz(p int default _job_slot(18, 1, 4)) returns void
language plpgsql security definer set search_path to 'public' as $$
declare k int;
begin
  if p >= 14 then perform _cron_call('buzz', '{"phase":"score"}'); return; end if;
  select greatest(6, least(8, ceil(count(*) / 14.0)))::int into k from topics where closed_at is null and coalesce(auto->>'status', '') <> 'excluded';
  if p * k < (select count(*) from topics where closed_at is null and coalesce(auto->>'status', '') <> 'excluded') then
    perform _cron_call('buzz', jsonb_build_object('phase', 'collect', 'offset', p * k, 'limit', k));
  end if;
end $$;

-- 매시간: 소개가 없거나 14일 지난 후보를 열린 판부터 40명씩. 없으면 부르지 않음
create or replace function public._job_blurb() returns int
language plpgsql security definer set search_path to 'public' as $$
declare v jsonb;
begin
  select jsonb_agg(id) into v from (
    select c.id from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
    where c.in_set and t.closed_at is null and (topic_open(t.id) or t.auto->>'status' = 'pending')
      and (c.blurb is null or c.blurb_at is null or c.blurb_at < now() - interval '14 days')
    order by topic_open(t.id) desc, c.blurb_at nulls first, c.id limit 40) x;
  if v is null then return 0; end if;
  perform _cron_call('blurb', jsonb_build_object('ids', v, 'limit', 40));
  return jsonb_array_length(v);
end $$;

-- 10분마다: 할 일이 있는 것만 부름(배역 분석, 배역 유형, 팬 광고 검수, 연기 유형 30분마다, 광고 패러디 1시간마다)
create or replace function public._job_fill(p int default extract(minute from now())::int) returns text
language plpgsql security definer set search_path to 'public' as $$
declare did text := '';
begin
  perform _job_try('rolecard', 'select public._rolecard_wake()');
  if jsonb_array_length(roletype_todo(1)) > 0 then perform _cron_call('roletype', '{"n":40}', 140000); did := did || 'roletype '; end if;
  if exists (select 1 from ad_creative where status = 'ai_wait') then perform _cron_call('vision', '{"ads":true,"n":10}', 140000); did := did || 'ads '; end if;
  if (p / 10) % 3 = 0 and exists (select 1 from _rtype_open_todo(1)) then perform _cron_call('rtype', '{"batch":8}', 140000); did := did || 'rtype '; end if;
  if p / 10 = 1 and exists (
    select 1 from (select distinct 'w:' || coalesce(t.work->>'media', case when t.work->>'kind' = '영화' then 'movie' else 'tv' end) || ':' || (t.work->>'tmdb_id') tg
                   from topics t where t.work ? 'tmdb_id' and coalesce(t.opens_at, now()) <= now() and (t.closes_at is null or t.closes_at > now())) w
    where exists (select 1 from unnest(cf_opts(w.tg)) i join cf_cat c on c.id = i and c.tg_only is null where not exists (select 1 from cf_parody q where q.tg = w.tg and q.cat_id = c.id)))
  then perform _cron_call('parody', '{"n":8}', 140000); did := did || 'parody '; end if;
  return did;
end $$;

-- 매주 수요일: 새 판 초안
create or replace function public._job_drafts(p int default _job_slot(4, 6, 10)) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  case p
    when 0 then perform _cron_call('autogen', '{"n":6}');
    when 1 then perform _cron_call('autogen', '{"bio":true,"n":3}');
    when 2 then perform _cron_call('ipgen', '{"news":true,"make":3}');
    when 3 then perform _cron_call('ipgen', '{"trend":2}');
    when 4 then perform ott_draft_kick();
    else null;
  end case;
end $$;

-- 매일: 방침에 적은 파기와 청소. 하나가 실패해도 나머지는 함
create or replace function public._job_cleanup() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  perform _job_try('purge_expired', 'select public.dc_purge_expired()');
  perform _job_try('waitlist_purge', 'select public.waitlist_purge()');
  perform _job_try('saved_guest_purge', 'select public.saved_guest_purge(200)');
  if extract(dow from now() at time zone 'UTC') = 1 then perform _job_try('purge_hidden_draft_cands', 'select public.purge_hidden_draft_cands()'); end if;
end $$;

create or replace function public._job_onair(p int default _job_slot(20, 7, 20)) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  case p
    when 0 then perform _cron_call('nowtitles', '{}', 60000);
    when 1 then perform _cron_call('charts', '{"tvmaze":true,"days":3,"trakt":true}');
    when 2 then perform _cron_call('ipsync', '{"grp":"buzz"}');
    else null;
  end case;
end $$;

-- 수, 목, 금: 넷플릭스 톱10을 한 번 받고(charts), 새 주가 들어왔으면 한국판 목록(ott10)을 채움
create or replace function public._job_netflix(p int default _job_slot(3, 27, 20)) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if p = 0 then perform _cron_call('charts', '{"netflix":true}');
  elsif (select max(week) from nf_top10 where scope = 'KR') > coalesce((select max(week) from ott_top10), '2000-01-01') then perform _cron_call('ott10'); end if;
end $$;

-- 하루 4번(01, 07, 13, 19시 UTC): 배우 뉴스 언급을 130명씩. 19시에는 TMDB와 위키 하루 값도
create or replace function public._job_signals(p int default (extract(minute from now())::int - 2) / 7) returns void
language plpgsql security definer set search_path to 'public' as $$
declare n int := jsonb_array_length(signal_targets()); h int := extract(hour from now() at time zone 'UTC');
begin
  if p * 130 < n then perform _cron_call('ingest', jsonb_build_object('action', 'signals', 'limit', 130, 'offset', p * 130)); end if;
  if h = 19 and p * 300 < n + 500 then perform _cron_call('ingest', jsonb_build_object('action', 'signals', 'daily', true, 'news', false, 'limit', 300, 'offset', p * 300)); end if;
end $$;

create or replace function public._job_pool(p int default _job_slot(16, 3, 20)) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if p = 0 then perform _cron_call('pool', '{"action":"kr","from":1,"to":2}');
  elsif p = 1 then perform _cron_call('pool', '{"action":"names","limit":150}'); end if;
end $$;

-- 매일: 사망일 갱신, 후보와 데이터 점검, 서버 점검
create or replace function public._job_health() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  perform _cron_call('deathsync');
  perform _job_try('qa_gate', 'select public.dc_qa_gate()');
  perform _job_try('qa', 'select * from public.dc_qa(true)');
  perform health_check();
end $$;

-- 서버 점검 알림에 묶음 작업의 실패와 데이터 점검의 심각한 항목을 넣음(지금 서버 정의에 두 덩어리만 더함)
do $m$
declare d text := pg_get_functiondef('public.health_check()'::regprocedure); a text := '  for st in select x from jsonb_array_elements(_feed_stale()) x loop'; b text;
begin
  if position('job:%' in d) = 0 then
    b := $x$  for r in select l.fn, count(*) k, max(l.err) m from health_log l where l.fn like 'job:%' and l.at > now() - interval '1 day' group by l.fn loop
    bad := bad || jsonb_build_object('fn', r.fn, 'err', left(r.k || '회 실패. ' || coalesce(r.m, ''), 200));
  end loop;
  for r in select distinct on (q.check_name) q.check_name, q.n from qa_result q where q.check_name in ('blocked_in_set', 'orig_cast_in_set', 'gender_mismatch', 'region_mismatch') and q.at > now() - interval '1 day' order by q.check_name, q.at desc loop
    if r.n > 0 then bad := bad || jsonb_build_object('fn', 'qa:' || r.check_name, 'err', r.n || '건'); end if;
  end loop;
$x$;
    if position(a in d) = 0 then raise exception 'health_check 정의가 달라짐'; end if;
    execute replace(d, a, b || a);
  end if;
end $m$;

do $r$
declare f text;
begin
  foreach f in array array['_cron_call(text,jsonb,integer)','_job_try(text,text)','_buddy_wake()','_rolecard_wake()','ott_draft_kick()','film_refresh_kick(integer)','yt_targets(integer)','signal_targets()','_job_slot(integer,integer,integer)',
    '_job_monthly(integer)','_job_cands(integer)','_job_buzz(integer)','_job_blurb()','_job_fill(integer)','_job_drafts(integer)','_job_cleanup()','_job_onair(integer)','_job_netflix(integer)','_job_signals(integer)','_job_pool(integer)','_job_health()'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon, authenticated';
  end loop;
end $r$;
grant execute on function public.yt_targets(integer), public.signal_targets() to service_role;

-- 5. 남겨 둘 작업: 부르는 방법만 바꾸고 시각과 횟수 조정
do $k$
declare r record;
begin
  for r in select * from (values
    ('dc-metrics-daily', null, $q$select public._cron_call('metrics')$q$),
    ('dc-kobis-daily', null, $q$select public._cron_call('kobis')$q$),
    ('dc-watch-daily', null, $q$select public._cron_call('watch', '{"n":12,"yq":8}')$q$),
    ('dc-newsfeed', null, $q$select public._cron_call('newsfeed', '{}', 140000)$q$),
    ('dc-prodgen-daily', null, $q$select public._cron_call('prodgen', '{"n":3}')$q$),
    ('dc-scout', null, $q$select public._cron_call('scout')$q$),
    ('dc-voicescan', null, $q$select public._cron_call('voicescan', '{"n":400}', 140000)$q$),
    ('dc-ingest-credits', '9 * * * *', $q$select public._cron_call('ingest', '{"action":"credits","limit":30}', 300000)$q$),
    ('dc-vs-pool', '3,33 * * * *', null),
    ('dc-cs-rematch', '19 */3 * * *', null),
    ('dc-film-refresh', '39 */2 * * *', null)) x(nm, sch, cmd) loop
    perform cron.alter_job(j.jobid, schedule := r.sch, command := r.cmd) from cron.job j where j.jobname = r.nm;
  end loop;
end $k$;

-- 6. 새 묶음 작업 16개
select cron.schedule('dc-m-monthly', '4-54/10 17-20 2 * *', 'select public._job_monthly()');
select cron.schedule('dc-m-cands', '2-58/4 17-18 * * 0', 'select public._job_cands()');
select cron.schedule('dc-m-buzz', '1-57/4 18 * * *', 'select public._job_buzz()');
select cron.schedule('dc-m-blurb', '34 * * * *', 'select public._job_blurb()');
select cron.schedule('dc-m-fill', '6-56/10 * * * *', 'select public._job_fill()');
select cron.schedule('dc-m-drafts', '6-46/10 4 * * 3', 'select public._job_drafts()');
select cron.schedule('dc-m-cleanup', '3 20 * * *', 'select public._job_cleanup()');
select cron.schedule('dc-m-onair', '7,27,47 20 * * *', 'select public._job_onair()');
select cron.schedule('dc-m-netflix', '27,47 3 * * 3-5', 'select public._job_netflix()');
select cron.schedule('dc-m-signals', '2-58/7 1,7,13,19 * * *', 'select public._job_signals()');
select cron.schedule('dc-m-yt', '10,30 19 * * *', $q$select public._cron_call('yt', '{"n":45}', 120000)$q$);
select cron.schedule('dc-m-pool', '3,23 16 * * 0', 'select public._job_pool()');
select cron.schedule('dc-m-fame', '23,28 20 * * *', $q$select case when extract(minute from now()) < 28 then public.fl_fame_fetch() end; select case when extract(minute from now()) >= 28 then public.fl_fame_collect() end$q$);
select cron.schedule('dc-m-pageviews', '12,37 20 * * *', $q$select case when extract(minute from now()) >= 37 then public._cron_call('pageviews', '{"days":3}') when extract(dow from now() at time zone 'UTC') = 0 then public._cron_call('pageviews', '{"targets":true}') end$q$);
select cron.schedule('dc-m-scores', '43 19 * * *', 'select public._taste_pop_cut_refresh(); select public.dc_vs_rate()');
select cron.schedule('dc-m-health', '47 15 * * *', 'select public._job_health()');
