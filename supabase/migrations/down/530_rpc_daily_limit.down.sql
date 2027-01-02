-- 급하면 첫 두 줄만 실행해도 상한이 꺼짐
alter role authenticator reset pgrst.db_pre_request;
notify pgrst, 'reload config';
do $$ declare r record; begin
  for r in select p.oid::regprocedure f from pg_proc p join public.rpc_limit l on l.fn = p.proname where p.pronamespace = 'public'::regnamespace and l.was_stable loop
    execute format('alter function %s stable', r.f);
  end loop;
end $$;
do $$ begin
  execute replace(pg_get_functiondef('public.health_check'::regproc), ' or exists (select 1 from rpc_limit rl where rl.fn = p.proname and rl.was_stable)', '');
  execute replace(pg_get_functiondef('public._job_cleanup'::regproc), E'  perform public._job_try(''rpc_tick'', ''select public._rpc_tick_purge()'');\n', '');
end $$;
notify pgrst, 'reload schema';
