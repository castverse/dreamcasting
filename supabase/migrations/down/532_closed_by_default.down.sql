-- go 함수를 먼저 예전 커밋(4950d42e)으로 되돌린 뒤 실행. odd 칸과 기록은 남김
alter default privileges for role postgres grant execute on functions to public;
alter default privileges for role postgres in schema public grant execute on functions to anon, authenticated;
alter default privileges for role postgres in schema public grant usage, select, update on sequences to anon, authenticated;
-- 사진 도구 열쇠가 날마다 바뀌는 것만 멈추기
do $$ begin
  if to_regprocedure('public._job_cleanup()') is not null then
    execute replace(pg_get_functiondef('public._job_cleanup'::regproc), E'  perform public._job_try(''face_tok'', ''select public._face_tok_roll()'');\n', '');
  end if;
  execute replace(pg_get_functiondef('public.admin_traffic'::regproc), 'c.odd is null and c.test_tag is null and ', '');
  execute replace(pg_get_functiondef('public.ops_bi'::regproc), 'odd is null and test_tag is null and ', '');
  execute 'create or replace view mart.watch_intent as ' || replace(replace(replace(pg_get_viewdef('mart.watch_intent'::regclass), '(o.odd IS NULL) AND ', ''), '(o.test_tag IS NULL) AND ', ''), 'o.odd IS NULL AND ', '');
end $$;
