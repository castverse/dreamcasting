-- 415 되돌리기
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.my_insights()'::regprocedure);
  n := replace(d, $q$where o.user_id<>me and not exists(select 1 from profiles z where z.id=o.user_id and z.private) group by o.user_id$q$, $q$where o.user_id<>me group by o.user_id$q$);
  if n = d then raise exception 'my_insights(): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.my_eyes(integer)'::regprocedure);
  n := replace(d, $q$x.user_id not in (select id from fl) and not exists (select 1 from profiles z where z.id = x.user_id and z.private) group by 1$q$, $q$x.user_id not in (select id from fl) group by 1$q$);
  if n = d then raise exception 'my_eyes(integer): 바꿀 곳을 찾지 못함'; end if;
  execute n;
end $do$;
