-- 363: 원천 자료 끊김 감시 (12/18 스모크 테스트에서 발견)
-- 넷플릭스 주간 순위(nf_top10)가 12/13 주차를 못 받아 촉 16개, 박스오피스(kobis_box) 12/15 하루가 비어 촉 4개 정산이 멈춤.
-- 1) _feed_stale(): 자료별 마지막 시각과 기준을 비교해 늦은 것만 돌려줌. 결과 확정 시각이 이틀 지나도 열린 촉도 잡음
-- 2) health_check()가 이 결과를 실패로 함께 기록하고 관리자 알림
-- 3) 넷플릭스 수집은 수요일 한 번에서 수, 목, 금으로(새 주차가 없으면 바로 끝나므로 비용 없음)

create or replace function public._feed_stale()
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $$
  with kst as (select (now() at time zone 'Asia/Seoul')::date d)
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('feed', 'kobis_box', 'last', (select max(day) from kobis_box)::text) x
      where coalesce((select max(day) from kobis_box), '2000-01-01') < (select d from kst) - 2
    union all
    select jsonb_build_object('feed', 'kobis_box_gap', 'days', (select string_agg(g::date::text, ',') from generate_series((select d from kst) - 7, (select d from kst) - 2, interval '1 day') g
             where not exists (select 1 from kobis_box k where k.day = g::date)))
      where exists (select 1 from generate_series((select d from kst) - 7, (select d from kst) - 2, interval '1 day') g where not exists (select 1 from kobis_box k where k.day = g::date))
    union all
    select jsonb_build_object('feed', 'nf_top10', 'last', (select max(week) from nf_top10 where scope = 'KR')::text)
      where coalesce((select max(week) from nf_top10 where scope = 'KR'), '2000-01-01') < current_date - 12
    union all
    select jsonb_build_object('feed', 'ott_top10', 'last', (select max(week) from ott_top10)::text)
      where coalesce((select max(week) from ott_top10), '2000-01-01') < current_date - 12
    union all
    select jsonb_build_object('feed', 'news_item', 'last', (select max(created_at) from news_item)::text)
      where coalesce((select max(created_at) from news_item), '2000-01-01') < now() - interval '12 hours'
    union all
    select jsonb_build_object('feed', 'pm_settle', 'open_overdue', count(*), 'kinds', string_agg(distinct kind, ','))
      from pm_market where status = 'open' and kind not in ('role', 'award') and resolve_at < now() - interval '2 days'
      having count(*) > 0
  ) s;
$$;
revoke execute on function public._feed_stale() from public, anon, authenticated;

create or replace function public.health_check()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare f record; c text; calls text[] := array[]::text[]; bad jsonb := '[]'::jsonb; n int := 0; t0 timestamptz := now(); msg text; r record; st jsonb;
begin
  for f in select p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace
           where s.nspname = 'public' and p.prokind = 'f' and p.provolatile in ('s','i') and p.pronargs = p.pronargdefaults
             and p.prorettype <> 'trigger'::regtype and p.proname not like 'health%' and p.proname not like 'pg\_%' and p.proname not like '\_%'
             and (select count(*) from pg_proc q where q.proname = p.proname and q.pronamespace = p.pronamespace) = 1 loop
    calls := calls || (quote_ident(f.proname) || '()');
  end loop;
  calls := calls || array['pm_feed(30)', 'talk_feed(20)', 'news_feed(20)', 'work_search(''듄'')', 'fl_market(null,50)', 'vs_pair()'];
  foreach c in array calls loop
    begin
      execute 'select 1 from (select ' || c || ') x limit 1';
      n := n + 1;
    exception when others then
      continue when sqlerrm ~ '로그인|운영자|권한';
      insert into health_log(fn, err) values (c, left(sqlerrm, 500));
      bad := bad || jsonb_build_object('fn', c, 'err', left(sqlerrm, 200));
    end;
  end loop;
  for r in select j.jobname, max(d.return_message) m, count(*) k from cron.job_run_details d join cron.job j on j.jobid = d.jobid
           where d.status = 'failed' and d.start_time > now() - interval '1 day' group by j.jobname loop
    insert into health_log(fn, err) values ('cron:' || r.jobname, left(r.k || '회 실패. ' || coalesce(r.m, ''), 500));
    bad := bad || jsonb_build_object('fn', 'cron:' || r.jobname, 'err', left(r.k || '회 실패. ' || coalesce(r.m, ''), 200));
  end loop;
  -- 모델 밤 작업(model_run) 실패: 함수 안에서 오류를 잡아 기록하므로 cron 실패로는 보이지 않음
  for r in select m.kind, m.space, max(m.note) m, count(*) k from model_run m
           where m.ok = false and m.built_at > now() - interval '1 day' group by m.kind, m.space loop
    insert into health_log(fn, err) values ('model:' || r.kind || ':' || r.space, left(r.k || '회 실패. ' || coalesce(r.m, ''), 500));
    bad := bad || jsonb_build_object('fn', 'model:' || r.kind || ':' || r.space, 'err', left(r.k || '회 실패. ' || coalesce(r.m, ''), 200));
  end loop;
  -- 원천 자료 끊김(363): cron은 성공해도 자료가 안 들어온 경우
  for st in select x from jsonb_array_elements(_feed_stale()) x loop
    insert into health_log(fn, err) values ('feed:' || (st->>'feed'), left(st::text, 500));
    bad := bad || jsonb_build_object('fn', 'feed:' || (st->>'feed'), 'err', left(st::text, 200));
  end loop;
  if jsonb_array_length(bad) > 0 and not exists (select 1 from notices where kind = 'health' and created_at > now() - interval '20 hours') then
    msg := '서버 점검에서 ' || jsonb_array_length(bad) || '건 실패: ' || (select string_agg(x->>'fn', ', ') from jsonb_array_elements(bad) x);
    insert into notices(user_id, kind, body, link) select id, 'health', left(msg, 300), 'admin.html' from profiles where is_admin;
  end if;
  return jsonb_build_object('ok', n, 'bad', bad, 'ms', round(extract(epoch from now() - t0) * 1000));
end $function$;

do $$ begin
  if exists (select 1 from cron.job where jobname = 'dc-charts-netflix-weekly') then
    perform cron.alter_job((select jobid from cron.job where jobname = 'dc-charts-netflix-weekly'), schedule := '27 3 * * 3,4,5');
  end if;
end $$;
