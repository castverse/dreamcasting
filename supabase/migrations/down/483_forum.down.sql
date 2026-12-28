-- 483 되돌리기. 아무 글도 지우지 않음. 그 사이 쓴 배우 글, 댓글, 좋아요, 지운 상태를 예전 표로 옮긴 뒤 예전 정의로 돌아감(예전 표는 280자까지라 긴 글은 앞부분만, 전체는 thread_comments에 남음)
set local lock_timeout = '3s';
drop view if exists public.fan_posts;
alter table public.fan_posts_old rename to fan_posts;
drop trigger if exists thread_mem on public.thread_comments;
drop trigger if exists thread_in on public.thread_comments;
update public.fan_posts f set hidden = c.deleted, likes = c.up from public.thread_comments c where c.old_fan_id = f.id;
update public.thread_comments set old_fan_id = nextval(pg_get_serial_sequence('public.fan_posts', 'id')) where person_id is not null and old_fan_id is null and ckey = repeat('0', 32);
insert into public.fan_posts(id, person_id, user_id, body, likes, hidden, created_at, parent_id, role_id, topic) overriding system value
  select c.old_fan_id, c.person_id, c.user_id, left(c.body, 280), c.up, c.deleted, c.created_at, q.old_fan_id, c.role_id, c.ptopic
  from public.thread_comments c left join public.thread_comments q on q.id = c.parent_id
  where c.old_fan_id is not null and not exists (select 1 from public.fan_posts f where f.id = c.old_fan_id) order by c.parent_id nulls first, c.id;
insert into public.fan_post_likes(user_id, post_id) select v.user_id, c.old_fan_id from public.thread_votes v join public.thread_comments c on c.id = v.comment_id where v.v = 1 and c.old_fan_id is not null on conflict do nothing;
-- 옮겨 온 복사본은 숨김(지운 상태는 위에서 fan_posts로 옮겨 둠)
update public.thread_comments set deleted = true where only_fan;
-- 바꾼 함수와 뷰는 반영 직전 정의(backup.fndefs_483)로
do $d$ declare r record; begin for r in select def from backup.fndefs_483 order by ord loop execute r.def; end loop; end $d$;
drop function if exists public.forum_put(text, text, bigint, bigint, bigint, bigint, text), public.forum_feed(text, bigint, bigint, text, int), public.forum_comments(bigint), public.forum_topics(text, int), public._thread_in(), public._thread_mem(), public._forum_ok(bigint);
