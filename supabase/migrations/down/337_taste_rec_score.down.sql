-- 337 되돌리기: 추천 점수 함수를 지우고 health_check를 336 이전 서버 정의(model_run 단락 없음)로 돌림. 스위치 줄은 꺼 둠(지우지 않음)
-- 실행 전: select backup_table('app_config');
begin;
update public.app_config set v = jsonb_set(v, '{on}', 'false') where k = 'taste_rec';
drop function if exists public.taste_rec_cands(uuid, bigint, integer);
create or replace function public.health_check()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare f record; c text; calls text[] := array[]::text[]; bad jsonb := '[]'::jsonb; n int := 0; t0 timestamptz := now(); msg text; r record;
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
  if jsonb_array_length(bad) > 0 and not exists (select 1 from notices where kind = 'health' and created_at > now() - interval '20 hours') then
    msg := '서버 점검에서 ' || jsonb_array_length(bad) || '건 실패: ' || (select string_agg(x->>'fn', ', ') from jsonb_array_elements(bad) x);
    insert into notices(user_id, kind, body, link) select id, 'health', left(msg, 300), 'admin.html' from profiles where is_admin;
  end if;
  return jsonb_build_object('ok', n, 'bad', bad, 'ms', round(extract(epoch from now() - t0) * 1000));
end $function$;
commit;
