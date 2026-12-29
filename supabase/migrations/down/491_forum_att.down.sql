-- 491 되돌리기: 끄기만 하면 파일 붙이기가 멈춤. 자료는 지우지 않음
update app_config set v = '{"on":false}' where k = 'forum_att';
do $$ declare d text; begin
  d := pg_get_functiondef('public.forum_feed(text,bigint,bigint,text,integer)'::regprocedure);
  execute replace(replace(d, ' c.title hd, _forum_att(c.id, u) att,', ''), 'concat_ws('' '', c.title, c.body,', 'concat_ws('' '', c.body,');
  d := pg_get_functiondef('public.forum_comments(bigint)'::regprocedure);
  execute replace(d, ' case when not c.deleted then _forum_att(c.id, auth.uid()) end att,', '');
  d := pg_get_functiondef('public._job_fill(integer)'::regprocedure);
  execute regexp_replace(d, '\n  perform _job_try\(''forum''[^\n]*', '');
end $$;
-- 화면을 앞 판으로 되돌린 뒤에만: drop function forum_post(text,text,text,bigint,bigint,bigint,bigint,text,jsonb,boolean);
