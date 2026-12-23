-- 421 되돌리기: 스위치를 먼저 끄고 예약 작업을 멈춘 뒤, pm_settle과 _feed_stale을 예전 규칙으로. 근거 기록 표(verify_case, verify_src, verify_log)는 남겨 둠
update app_config set v = '{"ev":false,"cast":false}' where k = 'auto_verify';
select cron.unschedule(jobid) from cron.job where jobname = 'dc-verify';
drop function if exists _verify_kick(), verify_todo(text[], int), verify_put(jsonb), admin_verify(text), pm_ev_undo(bigint), admin_reveal_undo(bigint), _cast_reopen(bigint, text), _award_undo(text, text), _verify_on(text);
do $do$
declare d text := pg_get_functiondef('public.pm_settle()'::regprocedure);
begin
  d := replace(d, $a$(pm.kind = 'ev' and (pm.ref ? 'win' or pm.ref ? 'void' or (pm.resolve_at <= now() - interval '10 days' and not pm.ref ? 'hold')))$a$, $a$(pm.kind = 'ev' and (pm.ref ? 'win' or pm.resolve_at <= now()))$a$);
  d := replace(d, $a$else xa := 0; xb := 0; end if;
      end if;
      if not ok$a$, $a$elsif m.hit is not null then
          if m.resolve_at < now() - interval '10 days' then xa := 0; xb := 0; else continue; end if;
        else xa := 0; xb := 1; end if;
      end if;
      if not ok$a$);
  execute d;
  d := pg_get_functiondef('public._feed_stale()'::regprocedure);
  execute replace(d, $a$resolve_at < now() - case when kind = 'ev' then interval '11 days' else interval '2 days' end and not coalesce(ref ? 'hold', false)$a$, $a$resolve_at < now() - interval '2 days'$a$);
end $do$;
