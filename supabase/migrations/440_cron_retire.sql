-- 440 묶음 작업(438)으로 대신한 옛 예약 작업과 안 쓰는 작업을 끔(12/23 David 승인). 지우지 않고 active=false
-- 되살리기: down/440, 하나만 되살리기 select cron.alter_job(번호, active := true)
do $$
declare n int;
begin
  -- 묶음으로 대신한 것
  perform cron.alter_job(jobid, active := false) from cron.job where active and jobname in (
    'dc-blurb-daily','dc-blurb-daily-1','dc-blurb-daily-2','dc-blurb-daily-3','dc-blurb-daily-4','dc-blurb-daily-5','dc-blurb-daily-6',
    'dc-pool-weekly','dc-pool-names-weekly',
    'dc-recommend-w0','dc-recommend-w2','dc-recommend-w4','dc-recommend-w6','dc-recommend-w8','dc-recommend-w10','dc-recommend-w12','dc-recommend-w14','dc-recommend-w16','dc-recommend-w18',
    'dc-qa-daily','dc-qa-gate','dc-qa-gate-weekly','dc-health-daily',
    'dc-purge-daily','dc-waitlist-purge','dc-saved-purge','dc-purge-draft-cands',
    'dc-ingest-signals-hourly','dc-ingest-signals-daily',
    'dc-buzz-collect-0','dc-buzz-collect-1','dc-buzz-collect-2','dc-buzz-collect-3','dc-buzz-collect-4','dc-buzz-collect-5','dc-buzz-score',
    'dc-vs-rate','dc-pop-cut-daily','dc-pageviews-daily','dc-pageviews-targets-weekly',
    'dc-ipsync-us_film','dc-ipsync-us_tv','dc-ipsync-netflix_tv','dc-ipsync-netflix_film','dc-ipsync-ott_tv','dc-ipsync-biopic','dc-igdb-link','dc-igdb-chars',
    'dc-arc-kr-tv','dc-arc-kr-movie','dc-arc-kr-people','dc-arc-sort-ask','dc-arc-sort-take',
    'dc-charts-netflix-weekly','dc-ott10','dc-charts-tvmaze-daily','dc-ipsync-buzz-daily','dc-nowtitles',
    'dc-autogen-weekly','dc-autogen-bio-weekly','dc-ipgen-weekly','dc-ipgen-trend-daily','dc-ott10-draft',
    'dc-yt-daily','dc-yt-daily-2',
    'dc-rolecard','dc-parody','dc-roletype','dc-ad-review','dc-rtype-open',
    'dc-fl-fame-fetch','dc-fl-fame-collect',
    -- 멈춘 것: 결과를 읽는 곳이 없거나 기능이 꺼져 있음
    'dc-ingest-remakes-weekly','dc-books-daily','dc-debate-settle','dc-taste-vec','dc-fl-spot');
  select count(*) into n from cron.job where active and jobname like 'dc-m-%';
  if n <> 16 then raise exception '묶음 작업이 16개가 아님(%)', n; end if;
end $$;

-- 시험에서 고친 두 가지. 후보 소개는 40명이면 150초를 넘겨 끊김(한 번에 15명, 한 시간 세 번)
create or replace function public._job_blurb() returns int
language plpgsql security definer set search_path to 'public' as $$
declare v jsonb;
begin
  select jsonb_agg(id) into v from (
    select c.id from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
    where c.in_set and t.closed_at is null and (topic_open(t.id) or t.auto->>'status' = 'pending')
      and (c.blurb is null or c.blurb_at is null or c.blurb_at < now() - interval '14 days')
    order by topic_open(t.id) desc, c.blurb_at nulls first, c.id limit 15) x;
  if v is null then return 0; end if;
  perform _cron_call('blurb', jsonb_build_object('ids', v, 'limit', 15));
  return jsonb_array_length(v);
end $$;
select cron.alter_job(jobid, schedule := '14,34,54 * * * *') from cron.job where jobname = 'dc-m-blurb';

-- 유튜브 검색은 하루 100번뿐이고 watch, scout, offvid와 나눠 씀. 90번에서 60번으로(정산할 촉 작품이 맨 앞)
select cron.alter_job(jobid, command := $q$select public._cron_call('yt', '{"n":30}', 120000)$q$) from cron.job where jobname = 'dc-m-yt';
