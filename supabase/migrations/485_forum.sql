-- 485 팬 이야기 포럼(12/28 David "a 안으로 하자. 나머지도 모두 추천안대로 작업해줘.", 시안 53번)
-- 작품 글(thread_comments)과 배우 팬 토론(fan_posts)을 thread_comments 한 곳에 모음. 글에 붙인 작품, 배역, 배우가 곧 게시판.
-- 예전 팬 토론 글은 지우지 않고 fan_posts_old에 그대로 두고, 복사본은 그 배우 팬에게만 보임(only_fan). fan_posts는 같은 모양의 뷰라 예전 함수와 화면이 그대로 돌아감.
-- 싫어요 숫자는 화면으로 내보내지 않음. 되돌리기: supabase/migrations/down/485_forum.down.sql
-- 옮기는 동안 새 글이나 공감이 빠지지 않게 잠그고, 3초 안에 못 잠그면 그만둠
set local lock_timeout = '3s';
lock table public.fan_posts, public.fan_post_likes, public.thread_comments, public.thread_votes in share row exclusive mode;
select public.backup_table('thread_comments'), public.backup_table('thread_votes'), public.backup_table('fan_posts'), public.backup_table('fan_post_likes');
-- 되돌리기용: 바꾸기 직전 정의(다시 적용할 때는 처음 것을 그대로 둠)
create table if not exists backup.fndefs_485(ord int, def text);
insert into backup.fndefs_485 select * from (select 1 ord, 'create or replace view public.v_thread as ' || pg_get_viewdef('public.v_thread'::regclass) def
  union all select 2, 'create or replace view public.v_fan_posts as ' || pg_get_viewdef('public.v_fan_posts'::regclass)
  union all select 3, pg_get_functiondef(p.oid) from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('_post_mem','post_report','admin_post_reports','user_page','find_more','talk_feed','vote_thread','post_fan','like_fan_post','post_talk','post_thread')) z where not exists (select 1 from backup.fndefs_485);
revoke all on backup.fndefs_485 from public, anon, authenticated;

alter table public.thread_comments alter column topic_id drop not null;
alter table public.thread_comments
  add column if not exists person_id bigint references public.people(id) on delete cascade,
  add column if not exists ptopic text,
  add column if not exists only_fan boolean not null default false,
  add column if not exists thr_id bigint references public.thread_comments(id) on delete set null,
  add column if not exists re_id bigint references public.thread_comments(id) on delete set null,
  add column if not exists mem boolean not null default false,
  add column if not exists old_fan_id bigint;
do $d$ begin
  if not exists (select 1 from pg_constraint where conname = 'thread_comments_place') then
    alter table public.thread_comments add constraint thread_comments_place check (topic_id is not null or person_id is not null);
  end if;
end $d$;
create index if not exists thread_comments_person_idx on public.thread_comments(person_id, created_at desc) where person_id is not null;
create index if not exists thread_comments_parent_idx on public.thread_comments(parent_id) where parent_id is not null;
create index if not exists thread_comments_root_idx on public.thread_comments(created_at desc) where parent_id is null and not deleted;
create index if not exists thread_comments_thr_idx on public.thread_comments(thr_id) where thr_id is not null;
create index if not exists thread_comments_re_idx on public.thread_comments(re_id) where re_id is not null;
create unique index if not exists thread_comments_old_fan_idx on public.thread_comments(old_fan_id) where old_fan_id is not null;

-- 예전 팬 토론 글 옮기기: 첫 글, 답글, 공감 순
insert into public.thread_comments(topic_id, ckey, user_id, body, up, deleted, created_at, role_id, person_id, ptopic, only_fan, old_fan_id)
  select r.topic_id, repeat('0', 32), f.user_id, f.body, f.likes, f.hidden, f.created_at, f.role_id, f.person_id, f.topic, true, f.id
  from public.fan_posts f left join public.roles r on r.id = f.role_id where f.parent_id is null order by f.id
  on conflict (old_fan_id) where old_fan_id is not null do update set deleted = excluded.deleted, up = excluded.up;
insert into public.thread_comments(topic_id, ckey, parent_id, user_id, body, up, deleted, created_at, person_id, ptopic, only_fan, old_fan_id)
  select p.topic_id, repeat('0', 32), p.id, f.user_id, f.body, f.likes, f.hidden, f.created_at, f.person_id, f.topic, true, f.id
  from public.fan_posts f join public.thread_comments p on p.old_fan_id = f.parent_id where f.parent_id is not null order by f.id
  on conflict (old_fan_id) where old_fan_id is not null do update set deleted = excluded.deleted, up = excluded.up;
insert into public.thread_votes(user_id, comment_id, v)
  select l.user_id, c.id, 1 from public.fan_post_likes l join public.thread_comments c on c.old_fan_id = l.post_id on conflict do nothing;

-- v_fan_posts는 같은 칸으로 새 자리에서 읽음(예전 화면이 그대로 돌아감)
create or replace view public.v_fan_posts as
 select f.id, f.person_id, f.body, f.up as likes, f.created_at, p.nickname,
    (exists (select 1 from fan_follows ff where ff.user_id = f.user_id and ff.person_id = f.person_id)) as is_fan,
    f.parent_id, f.role_id, ro.ch as role_ch, ro.topic_id as role_tid, t.title as role_title, coalesce(f.ptopic, 'free') as topic
   from thread_comments f join profiles p on p.id = f.user_id
     left join roles ro on ro.id = f.role_id left join topics t on t.id = ro.topic_id
  where f.person_id is not null and not f.deleted and f.ckey = repeat('0', 32)
    and (not f.only_fan or f.user_id = auth.uid() or exists (select 1 from fan_follows w where w.user_id = auth.uid() and w.person_id = f.person_id));
alter table public.fan_posts rename to fan_posts_old;
create view public.fan_posts as
  select id, person_id, user_id, body, up as likes, deleted as hidden, created_at, parent_id, role_id, ptopic as topic from public.thread_comments where person_id is not null;
revoke all on public.fan_posts from public, anon, authenticated;

-- 글 목록 뷰: 싫어요 숫자(down)와 그것으로 셈한 점수는 내보내지 않음. 접힌 글인지(hidden)만
create or replace view public.v_thread as
 select t.id, t.topic_id, nullif(t.ckey, repeat('0', 32)) as ckey, t.parent_id, t.body, t.up, 0 as down, t.hidden, t.created_at,
    p.nickname, (t.user_id = auth.uid()) as mine, t.role_id, t.cand_id, c.name as cand_name, r.ch as role_ch,
    case when t.hidden then (-1)::numeric else t.up::numeric end as rank_score, p.fame
   from thread_comments t join profiles p on p.id = t.user_id left join candidates c on c.id = t.cand_id left join roles r on r.id = t.role_id
  where not t.deleted and t.topic_id is not null and not t.only_fan;

-- 이 글이나 댓글을 지금 볼 수 있나: 열린 작품, 숨기지 않은 배우, 예전 팬 토론은 그 배우 팬과 쓴 사람만
create or replace function public._forum_ok(p_id bigint) returns boolean
language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from thread_comments c join thread_comments q on q.id = coalesce(c.parent_id, c.id) left join topics t on t.id = q.topic_id left join people pe on pe.id = q.person_id
    where c.id = p_id and not q.deleted
      and (t.id is null or ((t.opens_at is null or t.opens_at <= now()) and coalesce(t.auto->>'status', 'approved') = 'approved' and not coalesce(t.auto ? 'hide', false)))
      and (pe.id is null or (not coalesce(pe.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = pe.id and ps.status = 'hidden')))
      and (not q.only_fan or (auth.uid() is not null and (q.user_id = auth.uid() or exists (select 1 from fan_follows ff where ff.user_id = auth.uid() and ff.person_id = q.person_id)))))
$f$;
-- 댓글은 어느 길로 달아도 첫 글의 배우와 볼 수 있는 범위를 그대로 물려받음
create or replace function public._thread_in() returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare q record;
begin
  select person_id, ptopic, only_fan into q from thread_comments where id = new.parent_id;
  if q.person_id is not null then
    if not _forum_ok(new.parent_id) then raise exception '댓글을 달 글을 찾을 수 없어요'; end if;
    new.person_id := q.person_id; new.ptopic := q.ptopic; new.only_fan := q.only_fan;
  end if;
  return new;
end $f$;
revoke all on function public._thread_in(), public._forum_ok(bigint) from public, anon, authenticated;
create or replace trigger thread_in before insert on public.thread_comments for each row when (new.parent_id is not null) execute function public._thread_in();

-- 고인에 관한 글인가: 붙인 배우도 봄
create or replace function public._post_mem(p_kind text, p_ref bigint) returns boolean
language plpgsql stable security definer set search_path to 'public' as $f$
declare v_body text; v_mem boolean := false; c record; v_root bigint;
begin
  select * into c from thread_comments where id = p_ref;
  v_body := c.body; v_root := c.parent_id;
  if v_root is not null and c.role_id is null then select role_id, cand_id into c.role_id, c.cand_id from thread_comments where id = v_root; end if;
  v_mem := exists (select 1 from people p where p.id = c.person_id and p.died is not null)
    or exists (select 1 from roles r join people p on p.id = r.orig_pid where p.died is not null and r.topic_id = c.topic_id and (c.role_id is null or r.id = c.role_id))
    or exists (select 1 from candidates k join people p on p.id = k.person_id where k.id = c.cand_id and p.died is not null);
  return coalesce(v_mem, false) or exists (select 1 from people p where p.died is not null and p.merged_into is null and char_length(p.name) >= 3 and strpos(coalesce(v_body, ''), p.name) > 0);
end $f$;
create or replace function public._thread_mem() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if _post_mem('talk', new.id) then update thread_comments set mem = true where id = new.id; end if;
  return null;
end $f$;
revoke all on function public._thread_mem() from public, anon, authenticated;
create or replace trigger thread_mem after insert on public.thread_comments for each row execute function public._thread_mem();
update public.thread_comments set mem = true where _post_mem('talk', id);

-- 신고: 배우 글도 같은 자리에 있으므로 종류를 하나로
do $d$
declare s text; fn text;
begin
  s := pg_get_functiondef('public.post_report'::regproc);
  s := replace(s, E'begin\n  if p_kind = ''fan'' then select', E'begin\n  if p_kind = ''fan'' then p_kind := ''talk''; if not exists (select 1 from thread_comments where id = p_id and person_id is not null) then p_id := null; end if; end if;\n  if p_kind = ''fan'' then select');
  if position('p_kind := ''talk''' in s) = 0 then raise exception 'post_report 자리를 찾지 못함'; end if;
  execute s;
  s := pg_get_functiondef('public.admin_post_reports'::regproc);
  s := replace(s, 'else t.title end place', 'else coalesce(t.title, pq.name) end place');
  s := replace(s, 'else ''#'' || c.topic_id || ''/talk'' end link', 'else coalesce(''#'' || c.topic_id || ''/talk'', ''#a/'' || pq.name || ''~'' || pq.id) end link');
  s := replace(s, 'left join topics t on t.id = c.topic_id', 'left join topics t on t.id = c.topic_id left join people pq on pq.id = c.person_id');
  if (length(s) - length(replace(s, 'pq', ''))) / 2 < 5 then raise exception 'admin_post_reports 자리를 찾지 못함'; end if;
  execute s;
  -- 배우 글의 공감이 두 번 세이지 않게
  s := pg_get_functiondef('public.user_page'::regproc);
  if position('coalesce(sum(up),0) from thread_comments where user_id = u and not deleted' in s) = 0 then raise exception 'user_page 자리를 찾지 못함'; end if;
  s := replace(s, 'coalesce(sum(up),0) from thread_comments where user_id = u and not deleted', 'coalesce(sum(up),0) from thread_comments where user_id = u and not deleted and person_id is null');
  if position('(select count(*) from thread_comments where user_id = u and not deleted)' in s) = 0 then raise exception 'user_page 글 수 자리를 찾지 못함'; end if;
  s := replace(s, '(select count(*) from thread_comments where user_id = u and not deleted)', '(select count(*) from thread_comments where user_id = u and not deleted and person_id is null)');
  execute s;
  -- 하루에 쓸 수 있는 수: 댓글을 많이 달아도 첫 글(고른 이유 포함)은 따로 셈
  foreach fn in array array['post_talk', 'post_thread'] loop
    s := pg_get_functiondef(('public.' || fn)::regproc);
    if position('if n >= 40 then' in s) = 0 then raise exception '% 자리를 찾지 못함', fn; end if;
    s := replace(s, 'if n >= 40 then', 'if (select count(*) from thread_comments where user_id = u and created_at > now() - interval ''1 day'' and (parent_id is null) = (parent is null)) >= 40 then');
    execute s;
  end loop;
  -- 전체 검색: 새 배우 글은 누구나 찾음, 예전 글은 그 배우 팬만, 작품에도 붙은 글은 한 번만
  s := pg_get_functiondef('public.find_more'::regproc);
  if position('from fan_posts f join people pe on pe.id = f.person_id left join profiles p on p.id = f.user_id' in s) = 0 or position('where u is not null and exists (select 1 from fan_follows ff where ff.user_id = u and ff.person_id = f.person_id)' in s) = 0
    or position('where c.parent_id is null and not c.deleted and not c.hidden and c.ckey' in s) = 0 then raise exception 'find_more 자리를 찾지 못함'; end if;
  s := replace(s, 'from fan_posts f join people pe on pe.id = f.person_id left join profiles p on p.id = f.user_id', 'from thread_comments f join people pe on pe.id = f.person_id left join profiles p on p.id = f.user_id');
  s := replace(s, 'where u is not null and exists (select 1 from fan_follows ff where ff.user_id = u and ff.person_id = f.person_id)', 'where (f.topic_id is null or f.only_fan) and not f.deleted and (not f.only_fan or (u is not null and exists (select 1 from fan_follows ff where ff.user_id = u and ff.person_id = f.person_id)))');
  if position('left join candidates ca on ca.id = c.cand_id' in s) = 0 or position('concat_ws('' '', c.body, t.title, r.ch, ca.name)' in s) = 0 then raise exception 'find_more 배우 자리를 찾지 못함'; end if;
  s := replace(s, 'left join candidates ca on ca.id = c.cand_id
      where', 'left join candidates ca on ca.id = c.cand_id left join people pc on pc.id = c.person_id
      where not coalesce(pc.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = pc.id and ps.status = ''hidden'') and not c.only_fan and');
  if position('people pc on' in s) = 0 then raise exception 'find_more 배우 줄을 찾지 못함'; end if;
  s := replace(s, 'concat_ws('' '', c.body, t.title, r.ch, ca.name)', 'concat_ws('' '', c.body, t.title, r.ch, ca.name, pc.name)');
  execute s;
  s := pg_get_functiondef('public.talk_feed'::regproc);
  if position('c.parent_id is null and not c.deleted' in s) = 0 then raise exception 'talk_feed 자리를 찾지 못함'; end if;
  s := replace(s, 'c.parent_id is null and not c.deleted', 'c.parent_id is null and not c.only_fan and not c.deleted');
  execute s;
end $d$;

-- 글 쓰기 한 곳. p_parent가 있으면 댓글, p_re는 답하는 댓글. 배우에게 붙이는 새 글은 그 배우의 팬만
create or replace function public.forum_put(p_body text, p_tid text default null, p_rid bigint default null, p_pid bigint default null, p_parent bigint default null, p_re bigint default null, p_tp text default null)
returns bigint language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := me(); b text := btrim(coalesce(p_body, '')); n int; na int; nid bigint; r thread_comments; c thread_comments; thr bigint; re bigint; nm text;
begin
  if char_length(b) not between 1 and 500 then raise exception '1~500자로 적어 주세요'; end if;
  if is_abusive(b) then raise exception '욕설이나 비속어가 들어간 글은 올릴 수 없어요'; end if;
  select count(*) filter (where (parent_id is null) = (p_parent is null)), count(*) into n, na from thread_comments where user_id = u and created_at > now() - interval '1 day';
  if n >= (case when p_parent is null then 40 else 100 end) then raise exception '오늘은 글을 충분히 썼어요. 내일 다시 와 주세요'; end if;
  if p_parent is not null then
    select * into r from thread_comments where id = p_parent and parent_id is null and not deleted;
    if r.id is null or r.ckey <> repeat('0', 32) then raise exception '댓글을 달 글을 찾을 수 없어요'; end if;
    if not _forum_ok(r.id) then raise exception '댓글을 달 글을 찾을 수 없어요'; end if;
    if p_re is not null then
      select * into c from thread_comments where id = p_re and parent_id = r.id and not deleted;
      if c.id is null then raise exception '답글을 달 댓글을 찾을 수 없어요'; end if;
      thr := coalesce(c.thr_id, c.id); re := c.id;
    end if;
    insert into thread_comments(topic_id, ckey, parent_id, user_id, body, person_id, ptopic, only_fan, thr_id, re_id)
      values (r.topic_id, r.ckey, r.id, u, b, r.person_id, r.ptopic, r.only_fan, thr, re) returning id into nid;
  else
    if p_rid is not null then select topic_id into p_tid from roles where id = p_rid; if p_tid is null then raise exception '배역을 찾을 수 없어요'; end if; end if;
    if p_tid is null and p_pid is null then raise exception '작품이나 배우를 하나 골라 주세요'; end if;
    if p_tid is not null and not exists (select 1 from topics where id = p_tid and (opens_at is null or opens_at <= now()) and coalesce(auto->>'status', 'approved') = 'approved' and not coalesce(auto ? 'hide', false)) then raise exception '작품을 찾을 수 없어요'; end if;
    if p_pid is not null then
      select name into nm from people where id = p_pid and merged_into is null and not coalesce(blocked, false);
      if nm is null then raise exception '배우를 찾을 수 없어요'; end if;
      if not exists (select 1 from fan_follows where user_id = u and person_id = p_pid) then raise exception '새 글은 이 배우의 팬만 쓸 수 있어요'; end if;
      if p_tp is not null and p_tp not in ('rt','best','dks','role','free') then p_tp := null; end if;
    end if;
    insert into thread_comments(topic_id, ckey, user_id, body, role_id, person_id, ptopic)
      values (p_tid, repeat('0', 32), u, b, p_rid, p_pid, case when p_pid is not null then coalesce(p_tp, 'free') end) returning id into nid;
  end if;
  if na < 5 then perform award(u, 3, '팬 이야기', 'thread:' || nid); end if;
  insert into events(kind, user_id, topic_id, role_id, person_id, meta)
    values (case when coalesce(p_pid, r.person_id) is not null then 'fan_post' else 'thread_post' end, u, coalesce(p_tid, r.topic_id), p_rid, coalesce(p_pid, r.person_id), jsonb_build_object('id', nid, 'reply', p_parent is not null));
  return nid;
end $f$;

-- 예전 화면이 부르는 이름은 그대로 두고 새 자리에 씀
create or replace function public.post_fan(pid bigint, txt text, parent bigint, rid bigint, tp text default null) returns bigint
language plpgsql security definer set search_path to 'public' as $f$
begin
  if parent is not null then return forum_put(txt, p_parent => parent); end if;
  return forum_put(txt, null, case when coalesce(tp, 'role') = 'role' then rid end, pid, null, null, coalesce(tp, case when rid is not null then 'role' end));
end $f$;
create or replace function public.post_fan(pid bigint, txt text) returns bigint
language sql security definer set search_path to 'public' as $f$ select forum_put(txt, p_pid => pid) $f$;
create or replace function public.like_fan_post(fid bigint) returns void
language plpgsql security definer set search_path to 'public' as $f$
begin
  if not exists (select 1 from thread_comments where id = fid and person_id is not null) then raise exception '글을 찾을 수 없어요'; end if;
  if not exists (select 1 from thread_votes where user_id = auth.uid() and comment_id = fid and v = 1) then perform vote_thread(fid, 1); end if;
end $f$;

-- 좋아요, 싫어요: 고인에 관한 글에는 싫어요 없음, 싫어요 숫자는 돌려주지 않음
create or replace function public.vote_thread(cid bigint, val integer) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := me(); old smallint; au uuid; r record; m int := val;
begin
  if val not in (-1, 1) then raise exception '잘못된 요청'; end if;
  select user_id, mem into r from thread_comments where id = cid and not deleted for update;
  au := r.user_id;
  if au is null or not _forum_ok(cid) then raise exception '글을 찾을 수 없어요'; end if;
  if au = u then raise exception '내 글에는 누를 수 없어요'; end if;
  select v into old from thread_votes where user_id = u and comment_id = cid;
  if val = -1 and old is distinct from -1 and (r.mem or _post_mem('talk', cid) or exists (select 1 from thread_comments c join thread_comments q on q.id = c.parent_id where c.id = cid and q.mem)) then raise exception '세상을 떠난 배우에 관한 글에는 싫어요를 받지 않아요'; end if;
  if old is null then
    insert into thread_votes(user_id, comment_id, v) values (u, cid, val);
    update thread_comments set up = up + (val = 1)::int, down = down + (val = -1)::int where id = cid;
    if val = 1 then perform award(au, 1, '토론 추천', 'tup:' || cid || ':' || u); end if;
  elsif old = val then
    delete from thread_votes where user_id = u and comment_id = cid;
    update thread_comments set up = up - (val = 1)::int, down = down - (val = -1)::int where id = cid;
    m := 0;
  else
    update thread_votes set v = val where user_id = u and comment_id = cid;
    update thread_comments set up = up + (val = 1)::int - (val = -1)::int, down = down + (val = -1)::int - (val = 1)::int where id = cid;
  end if;
  update thread_comments set hidden = (down >= 5 and down > up * 2) where id = cid returning up, hidden into r;
  return jsonb_build_object('up', r.up, 'down', 0, 'hidden', r.hidden, 'my', m);
end $f$;

-- 첫 글 목록. 작품, 배역, 배우, 낱말로 거름. 차례는 화면이 정함
create or replace function public.forum_feed(p_tid text default null, p_rid bigint default null, p_pid bigint default null, p_q text default null, lim int default 80)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := auth.uid(); tk text[]; o jsonb;
begin
  perform api_quota_hit('forum_feed', 1500, 4000);
  if nullif(btrim(coalesce(p_q, '')), '') is not null then
    select array_agg(x) into tk from (select dc_norm(w) x from regexp_split_to_table(left(btrim(p_q), 60), '\s+') w) z where x <> '';
    if tk is null then return '[]'::jsonb; end if;
  end if;
  select coalesce(jsonb_agg(to_jsonb(z) order by z.at desc), '[]'::jsonb) into o from (
    select c.id, c.topic_id tid, t.title, coalesce(t.work->>'poster', '') poster, c.role_id rid, ro.ch, ro.orig_pid opid, case when ca.in_set then ca.name end cand, case when ca.in_set then ca.person_id end cpid,
      c.person_id pid, pe.name person, c.body, c.up, p.nickname nick, c.created_at at, c.hidden fold, c.mem, c.only_fan old,
      coalesce(c.user_id = u, false) mine, coalesce((select v.v from thread_votes v where v.user_id = u and v.comment_id = c.id), 0) my,
      (select count(*) from thread_comments r where r.parent_id = c.id and not r.deleted) replies,
      case when tk is null or (select bool_and(strpos(dc_norm(concat_ws(' ', c.body, t.title, ro.ch, ca.name, pe.name)), x) > 0) from unnest(tk) x) then null
        else (select left(r.body, 120) from thread_comments r where r.parent_id = c.id and not r.deleted and not r.hidden and (select bool_and(strpos(dc_norm(r.body), x) > 0) from unnest(tk) x) order by r.up desc limit 1) end hit
    from thread_comments c left join topics t on t.id = c.topic_id left join roles ro on ro.id = c.role_id left join candidates ca on ca.id = c.cand_id
      left join people pe on pe.id = c.person_id left join profiles p on p.id = c.user_id
    where c.parent_id is null and not c.deleted and c.ckey = '00000000000000000000000000000000'
      and (t.id is null or ((t.opens_at is null or t.opens_at <= now()) and coalesce(t.auto->>'status', 'approved') = 'approved' and not coalesce(t.auto ? 'hide', false)))
      and (pe.id is null or (not coalesce(pe.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = pe.id and ps.status = 'hidden')))
      and (not c.only_fan or (p_pid is not null and u is not null and (c.user_id = u or exists (select 1 from fan_follows ff where ff.user_id = u and ff.person_id = c.person_id))))
      and (p_tid is null or c.topic_id = p_tid) and (p_rid is null or c.role_id = p_rid) and (p_pid is null or c.person_id = p_pid)
      and (tk is null or (select bool_and(strpos(dc_norm(concat_ws(' ', c.body, t.title, ro.ch, ca.name, pe.name)), x) > 0) from unnest(tk) x)
        or exists (select 1 from thread_comments r where r.parent_id = c.id and not r.deleted and not r.hidden and (select bool_and(strpos(dc_norm(r.body), x) > 0) from unnest(tk) x)))
    order by c.created_at desc limit least(greatest(coalesce(lim, 80), 1), 120)) z;
  return o;
end $f$;

-- 한 글의 댓글. thr 첫 댓글 번호, re_nick 답하는 사람. 답글이 남은 채 지워진 댓글은 자리만(gone)
create or replace function public.forum_comments(p_id bigint) returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(to_jsonb(z) order by z.at), '[]'::jsonb) from (
    select c.id, c.thr_id thr, c.re_id re, case when not rc.deleted then rp.nickname end re_nick, case when c.deleted then '' else c.body end body, case when c.deleted then 0 else c.up end up, c.hidden and not c.deleted fold,
      (c.mem or q.mem) mem, c.created_at at, case when not c.deleted then p.nickname end nick, c.deleted gone,
      not c.deleted and coalesce(c.user_id = auth.uid(), false) mine, coalesce((select v.v from thread_votes v where v.user_id = auth.uid() and v.comment_id = c.id), 0) my
    from thread_comments q join thread_comments c on c.parent_id = q.id left join profiles p on p.id = c.user_id
      left join thread_comments rc on rc.id = c.re_id left join profiles rp on rp.id = rc.user_id
    where q.id = p_id and q.parent_id is null and q.ckey = '00000000000000000000000000000000' and _forum_ok(q.id)
      and (not c.deleted or (c.thr_id is null and exists (select 1 from thread_comments k where k.thr_id = c.id and not k.deleted)))
    order by c.created_at limit 400) z
$f$;

-- 이야기가 있는 주제(작품, 배역, 배우)와 글 수. 글 수만이고 득표나 선호 집계는 없음
create or replace function public.forum_topics(p_q text default null, lim int default 7) returns jsonb
language sql volatile security definer set search_path to 'public' as $f$
  select api_quota_hit('forum_topics', 1500, 4000);
  with r as (select c.topic_id, c.role_id, c.person_id, c.created_at, t.title, coalesce(t.work->>'poster', '') poster, ro.ch, pe.name
      from thread_comments c left join topics t on t.id = c.topic_id left join roles ro on ro.id = c.role_id left join people pe on pe.id = c.person_id
      where c.parent_id is null and not c.deleted and not c.hidden and not c.only_fan and c.ckey = '00000000000000000000000000000000'
        and (t.id is null or ((t.opens_at is null or t.opens_at <= now()) and coalesce(t.auto->>'status', 'approved') = 'approved' and not coalesce(t.auto ? 'hide', false)))
        and (pe.id is null or (not coalesce(pe.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = pe.id and ps.status = 'hidden')))),
  z as (select 'w' k, topic_id ref, max(title) n, null::text s, max(poster) poster, count(*) c, max(created_at) at from r where topic_id is not null group by topic_id
    union all select 'r', role_id::text, max(ch), max(title), max(poster), count(*), max(created_at) from r where role_id is not null group by role_id
    union all select 'a', person_id::text, max(name), null, '', count(*), max(created_at) from r where person_id is not null group by person_id)
  select coalesce(jsonb_agg(jsonb_build_object('k', k, 'ref', ref, 'n', n, 's', s, 'poster', poster, 'c', c) order by c desc, at desc), '[]'::jsonb) from (
    select * from z where nullif(dc_norm(coalesce(p_q, '')), '') is null or strpos(dc_norm(n), dc_norm(p_q)) > 0 order by c desc, at desc limit least(greatest(coalesce(lim, 7), 1), 20)) y
$f$;

revoke all on function public.forum_put(text, text, bigint, bigint, bigint, bigint, text), public.vote_thread(bigint, integer), public.post_fan(bigint, text), public.post_fan(bigint, text, bigint, bigint, text), public.like_fan_post(bigint) from public, anon;
grant execute on function public.forum_put(text, text, bigint, bigint, bigint, bigint, text), public.vote_thread(bigint, integer), public.post_fan(bigint, text), public.post_fan(bigint, text, bigint, bigint, text), public.like_fan_post(bigint) to authenticated;
revoke all on function public.forum_feed(text, bigint, bigint, text, int), public.forum_comments(bigint), public.forum_topics(text, int) from public;
grant execute on function public.forum_feed(text, bigint, bigint, text, int), public.forum_comments(bigint), public.forum_topics(text, int) to anon, authenticated;
