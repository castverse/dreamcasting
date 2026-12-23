-- 443(서버에는 442_cron_isolate라는 이름으로 반영됨) 리뷰에서 고친 것: 묶음의 한 단계가 실패해도 나머지가 돌게, 매주 후보를 채운 직후 후보 점검
create or replace function public._job_cands(p int default _job_slot(17, 2, 4)) returns int
language plpgsql security definer set search_path to 'public' as $$
declare r record; n int := 0;
begin
  -- 열린 판을 30조각으로 나눔(recommend는 한꺼번에 3개 넘게 부르면 자원 한도에 걸림). 다 채운 뒤 19:06에 후보 점검
  if p = 31 then perform _job_try('qa_gate', 'select public.dc_qa_gate()'); return 0; end if;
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
select cron.alter_job(jobid, schedule := '2-58/4 17-19 * * 0') from cron.job where jobname = 'dc-m-cands';

create or replace function public._job_fill(p int default extract(minute from now())::int) returns text
language plpgsql security definer set search_path to 'public' as $$
declare did text := '';
begin
  perform _job_try('rolecard', 'select public._rolecard_wake()');
  perform _job_try('roletype', $q$select public._cron_call('roletype', '{"n":40}', 140000) where jsonb_array_length(public.roletype_todo(1)) > 0$q$);
  perform _job_try('ads', $q$select public._cron_call('vision', '{"ads":true,"n":10}', 140000) where exists (select 1 from public.ad_creative where status = 'ai_wait')$q$);
  if (p / 10) % 3 = 0 then did := did || 'rtype ';
    perform _job_try('rtype', $q$select public._cron_call('rtype', '{"batch":8}', 140000) where exists (select 1 from public._rtype_open_todo(1))$q$); end if;
  if p / 10 = 1 then did := did || 'parody ';
    perform _job_try('parody', $q$select public._cron_call('parody', '{"n":8}', 140000) where exists (
      select 1 from (select distinct 'w:' || coalesce(t.work->>'media', case when t.work->>'kind' = '영화' then 'movie' else 'tv' end) || ':' || (t.work->>'tmdb_id') tg
                     from topics t where t.work ? 'tmdb_id' and coalesce(t.opens_at, now()) <= now() and (t.closes_at is null or t.closes_at > now())) w
      where exists (select 1 from unnest(cf_opts(w.tg)) i join cf_cat c on c.id = i and c.tg_only is null where not exists (select 1 from cf_parody q where q.tg = w.tg and q.cat_id = c.id)))$q$); end if;
  return did;
end $$;

create or replace function public._job_health() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  perform _job_try('deathsync', $q$select public._cron_call('deathsync')$q$);
  perform _job_try('qa_gate', 'select public.dc_qa_gate()');
  perform _job_try('qa', 'select * from public.dc_qa(true)');
  perform health_check();
end $$;
select cron.alter_job(jobid, command := $q$select public._job_try('pop_cut', 'select public._taste_pop_cut_refresh()'); select public._job_try('vs_rate', 'select public.dc_vs_rate()')$q$) from cron.job where jobname = 'dc-m-scores';
