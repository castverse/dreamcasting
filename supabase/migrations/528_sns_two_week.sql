-- 528: SNS 2주 시험(2027-01-01 PT David "추천안대로 모두 시작"). 규칙 docs/rules/2027-01-02-sns-2week.md
-- 1) sns_hot: 투표가 없는 화제까지, 작품마다 새로움, 속도, 할 말, 위험을 점수로
-- 2) sns_hot_seen: 큰 소식을 이미 알렸는지, 무엇을 골랐는지 기록
-- 3) _job_sns: 글감 고르기를 한국 9:30(태평양 16:30)으로 당김. 소식 모으기는 한국 9:13, 11:13, 13:13, 15:13, 19:13 다섯 번으로
create schema if not exists backup;
create table if not exists backup.fndefs_20270102_sns as
  select p.proname, pg_get_functiondef(p.oid) def, now() at from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = '_job_sns';
alter table backup.fndefs_20270102_sns enable row level security;

create table if not exists public.sns_hot_seen (
  key text primary key, title text, first_pub timestamptz, score int, big boolean default false,
  alerted_at timestamptz, picked_at timestamptz, note text, created_at timestamptz default now());
alter table public.sns_hot_seen enable row level security;
revoke all on public.sns_hot_seen from anon, authenticated;

create or replace function public.sns_hot(p_hours integer default 30)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with raw as (
    select i.id, i.kind, i.title, left(coalesce(i.summary, ''), 200) summary, i.url, i.source, i.pub, i.names, i.tids[1] tid,
      coalesce((select t.title from topics t where t.id = i.tids[1]), i.link_check->'works'->>0, (select c.work from cast_signal c where c.news_id = i.id and c.work is not null limit 1)) work
    from news_item i
    where i.pub > now() - make_interval(hours => least(greatest(p_hours, 1), 96)) and i.pub <= now() + interval '1 hour' and not coalesce(i.hidden, false) and i.kind <> 'incident'
      and i.title !~ '열애|결혼|이혼|파경|사망|별세|부고|고소|재판|마약|음주|논란|사과문|병원|투병|몸매|브이라인|다이어트|심각|혹평|힘 못'
      and not exists (select 1 from people p where p.name = any(i.names) and p.died is not null)
  ), n as (select *, cs_norm(split_part(work, ':', 1)) k from raw where coalesce(work, '') <> ''),
  g as (
    select k, (array_agg(work order by pub desc))[1] work, max(tid) tid, min(pub) first_pub, max(pub) last_pub,
      count(distinct source) srcs, count(distinct source) filter (where pub > now() - interval '12 hours') srcs12,
      bool_or(kind = 'award') award, bool_or(kind = 'cast') casting, bool_or(kind = 'release') rel,
      bool_or(title ~ '대상|수상|트로피|확정|재회|첫 방송|첫방|오늘 공개|드디어 공개|개봉') word,
      (jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'title', title, 'summary', summary, 'source', source, 'url', url, 'pub', pub) order by pub desc)) news
    from n where k <> '' group by k
  ), s as (
    select g.*, t.id is not null opened, round(extract(epoch from now() - g.last_pub) / 3600) age,
      greatest(0, 40 - extract(epoch from now() - g.last_pub) / 3600 * 40 / 30)::int fresh, least(30, 10 * (g.srcs - 1))::int speed,
      (case when t.id is not null then 10 else 0 end + case when g.award then 20 when g.casting then 12 when g.rel then 8 else 0 end)::int say
    from g left join topics t on t.id = g.tid and topic_open(t.id)
    where not exists (select 1 from sns_post p where p.kind = 'post' and p.status in ('approved', 'posting', 'posted') and p.created_at > now() - interval '10 days'
      and (p.topic_id = g.tid or cs_norm(p.title) like '%' || g.k || '%' and length(g.k) >= 2))
  )
  select coalesce(jsonb_agg(jsonb_build_object('key', s.k, 'work', s.work, 'topic', case when s.opened then s.tid end, 'score', s.fresh + s.speed + s.say,
      'why', jsonb_build_object('새로움', s.fresh, '속도', s.speed, '할말', s.say), 'hours', s.age, 'sources', s.srcs, 'first_pub', s.first_pub,
      'big', (s.award or s.word) and s.srcs >= 3 and s.srcs12 >= 2, 'alerted', h.alerted_at, 'news', jsonb_path_query_array(s.news, '$[0 to 3]')) order by s.fresh + s.speed + s.say desc), '[]')
  from (select * from s order by fresh + speed + say desc limit 20) s left join sns_hot_seen h on h.key = s.k $function$;

-- 큰 소식을 알렸거나 오늘 글로 골랐을 때 남김. 같은 소식을 두 번 알리지 않게
create or replace function public.sns_hot_mark(p_key text, p_what text, p_note text default null)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare x jsonb := (select q from jsonb_array_elements(sns_hot(96)) q where q->>'key' = p_key limit 1);
begin
  if p_what not in ('alert', 'pick') then raise exception 'alert 또는 pick'; end if;
  insert into sns_hot_seen(key, title, first_pub, score, big, alerted_at, picked_at, note)
  values (p_key, x->>'work', (x->>'first_pub')::timestamptz, (x->>'score')::int, coalesce((x->>'big')::boolean, false), case when p_what = 'alert' then now() end, case when p_what = 'pick' then now() end, p_note)
  on conflict (key) do update set alerted_at = coalesce(excluded.alerted_at, sns_hot_seen.alerted_at), picked_at = coalesce(excluded.picked_at, sns_hot_seen.picked_at), note = coalesce(excluded.note, sns_hot_seen.note);
end $function$;
revoke all on function public.sns_hot(integer), public.sns_hot_mark(text, text, text) from public, anon, authenticated;
grant execute on function public.sns_hot(integer), public.sns_hot_mark(text, text, text) to service_role;

do $do$ declare d text := pg_get_functiondef('public._job_sns'::regproc);
begin
  d := replace(d, 'lh = 17 and p_m / 10 = 4 and exists', 'lh = 16 and p_m / 10 = 4 and exists');
  d := replace(d, 'if lh = 17 and p_m / 10 = 1 then', 'if lh = 16 and p_m / 10 = 1 then');
  d := replace(d, 'if lh = 17 and p_m / 10 = 3 and', 'if lh = 16 and p_m / 10 = 3 and');
  if d ~ 'lh = 17' then raise exception '_job_sns 모양이 예상과 다름'; end if;
  execute d;
end $do$;
select cron.alter_job((select jobid from cron.job where jobname = 'dc-newsfeed'), schedule := '13 0,2,4,6,10 * * *');
