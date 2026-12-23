-- 비공개 회원은 닉네임을 알아도 팔로우할 수 없고, 닉네임으로 부르는 기록(적중, 팔로우 수, 리그 수상, 소장 목록)도 본인에게만 (12/23)
-- 예전에 따르던 줄은 지우지 않고 목록에서만 숨김. 친구 리그(my_leagues)는 스스로 들어간 사람끼리라 그대로.
-- 되돌리기: down/417_private_follow.down.sql

do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.user_follow_toggle(text)'::regprocedure);
  n := replace(d, $q$  else
    if (select count(*) from user_follow where follower = u) >= 200$q$, $q$  else
    if (select private from profiles where id = t) then raise exception '기록을 공개하지 않는 회원은 따를 수 없어요'; end if;
    if (select count(*) from user_follow where follower = u) >= 200$q$);
  if n = d then raise exception 'user_follow_toggle(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.my_eyes(integer)'::regprocedure);
  n := replace(d, $q$where f.follower = (select id from me)),$q$, $q$where f.follower = (select id from me) and not exists (select 1 from profiles z where z.id = f.followee and z.private)),$q$);
  if n = d then raise exception 'my_eyes(integer): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.my_following()'::regprocedure);
  n := replace(d, $q$where f.follower = auth.uid()$q$, $q$where f.follower = auth.uid() and not p.private$q$);
  if n = d then raise exception 'my_following(): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.user_follow_stats(text)'::regprocedure);
  n := replace(d, $q$where nickname = nick)$q$, $q$where nickname = nick and (not private or id = auth.uid()))$q$);
  if n = d then raise exception 'user_follow_stats(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.fl_honors(text)'::regprocedure);
  n := replace(d, $q$where p.nickname = nick$q$, $q$where p.nickname = nick and (not p.private or p.id = auth.uid())$q$);
  if n = d then raise exception 'fl_honors(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.av_room(text)'::regprocedure);
  n := replace(d, $q$where p.nickname = nick;$q$, $q$where p.nickname = nick and (not p.private or p.id = auth.uid());$q$);
  if n = d then raise exception 'av_room(text): 바꿀 곳을 찾지 못함'; end if;
  execute n;
end $do$;
