-- 12/7 David 승인: 하루 한 번 서버 함수 점검. 촉 정산이 이틀간 400으로 멈춘 일(196)이 다시 조용히 생기지 않게.
-- 읽기 전용(stable, immutable)이면서 인자 없이 부를 수 있는 public 함수 전부 + 핵심 함수 몇 개를 실제로 불러 보고,
-- 지난 하루 실패한 예약 작업(cron)도 모아 health_log에 남김. 실패가 있으면 관리자에게 사이트 안 알림(하루 한 번).
create table if not exists public.health_log(
  id bigserial primary key, at timestamptz not null default now(), fn text not null, err text not null);
alter table public.health_log enable row level security;
create index if not exists health_log_at on public.health_log(at desc);

create or replace function public.health_check() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare f record; c text; calls text[] := array[]::text[]; bad jsonb := '[]'::jsonb; n int := 0; t0 timestamptz := now(); msg text; r record;
begin
  for f in select p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace
           where s.nspname = 'public' and p.prokind = 'f' and p.provolatile in ('s','i') and p.pronargs = p.pronargdefaults
             and p.prorettype <> 'trigger'::regtype and p.proname not like 'health%' and p.proname not like 'pg\_%' and p.proname not like '\_%'
             and (select count(*) from pg_proc q where q.proname = p.proname and q.pronamespace = p.pronamespace) = 1 loop
    calls := calls || (quote_ident(f.proname) || '()');
  end loop;
  -- 핵심 함수(쓰기가 섞였거나 인자가 필요한 것)
  calls := calls || array['pm_feed(30)', 'talk_feed(20)', 'news_feed(20)', 'work_search(''듄'')', 'fl_market(null,50)', 'vs_pair()'];
  foreach c in array calls loop
    begin
      execute 'select 1 from (select ' || c || ') x limit 1';
      n := n + 1;
    exception when others then
      -- 로그인, 운영자 확인에서 막힌 것은 정상
      continue when sqlerrm ~ '로그인|운영자|권한';
      insert into health_log(fn, err) values (c, left(sqlerrm, 500));
      bad := bad || jsonb_build_object('fn', c, 'err', left(sqlerrm, 200));
    end;
  end loop;
  -- 지난 하루 실패한 예약 작업
  for r in select j.jobname, max(d.return_message) m, count(*) k from cron.job_run_details d join cron.job j on j.jobid = d.jobid
           where d.status = 'failed' and d.start_time > now() - interval '1 day' group by j.jobname loop
    insert into health_log(fn, err) values ('cron:' || r.jobname, left(r.k || '회 실패. ' || coalesce(r.m, ''), 500));
    bad := bad || jsonb_build_object('fn', 'cron:' || r.jobname, 'err', left(r.k || '회 실패. ' || coalesce(r.m, ''), 200));
  end loop;
  if jsonb_array_length(bad) > 0 and not exists (select 1 from notices where kind = 'health' and created_at > now() - interval '20 hours') then
    msg := '서버 점검에서 ' || jsonb_array_length(bad) || '건 실패: ' || (select string_agg(x->>'fn', ', ') from jsonb_array_elements(bad) x);
    insert into notices(user_id, kind, body, link) select id, 'health', left(msg, 300), 'admin.html' from profiles where is_admin;
  end if;
  return jsonb_build_object('ok', n, 'bad', bad, 'ms', round(extract(epoch from now() - t0) * 1000));
end $$;
revoke all on function public.health_check() from public, anon, authenticated;

-- 관리자 화면용: 지난 7일 실패 기록
create or replace function public.health_recent() returns setof health_log
language sql stable security definer set search_path to 'public' as $$
  select * from health_log where at > now() - interval '7 days' and exists (select 1 from profiles where id = auth.uid() and is_admin) order by at desc limit 200 $$;
grant execute on function public.health_recent() to authenticated;

select cron.schedule('dc-health-daily', '47 15 * * *', $$select public.health_check()$$);
