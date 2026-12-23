-- 417 되돌리기
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.user_follow_toggle(text)'::regprocedure);
  n := replace(d, $q$  else
    if (select private from profiles where id = t) then raise exception '기록을 공개하지 않는 회원은 따를 수 없어요'; end if;
    if (select count(*) from user_follow where follower = u) >= 200$q$, $q$  else
    if (select count(*) from user_follow where follower = u) >= 200$q$);
  if n = d then raise exception 'user_follow_toggle(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.my_eyes(integer)'::regprocedure);
  n := replace(d, $q$where f.follower = (select id from me) and not exists (select 1 from profiles z where z.id = f.followee and z.private)),$q$, $q$where f.follower = (select id from me)),$q$);
  if n = d then raise exception 'my_eyes(integer): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.my_following()'::regprocedure);
  n := replace(d, $q$where f.follower = auth.uid() and not p.private$q$, $q$where f.follower = auth.uid()$q$);
  if n = d then raise exception 'my_following(): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.user_follow_stats(text)'::regprocedure);
  n := replace(d, $q$where nickname = nick and (not private or id = auth.uid()))$q$, $q$where nickname = nick)$q$);
  if n = d then raise exception 'user_follow_stats(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.fl_honors(text)'::regprocedure);
  n := replace(d, $q$where p.nickname = nick and (not p.private or p.id = auth.uid())$q$, $q$where p.nickname = nick$q$);
  if n = d then raise exception 'fl_honors(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.av_room(text)'::regprocedure);
  n := replace(d, $q$where p.nickname = nick and (not p.private or p.id = auth.uid());$q$, $q$where p.nickname = nick;$q$);
  if n = d then raise exception 'av_room(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
end $do$;
