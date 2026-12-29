-- 491 이야기 포럼 첨부(시안 62번, David 12/29 승인 "추천안대로"): 글에는 사진 네 장과 PDF 하나, 댓글에는 사진 한 장, 둘 다 링크 하나
-- 사진과 PDF는 게스트 계정을 받았거나 로그인한 사람만(_acct_saved). 원본은 비공개 상자(forumin)에 두고, 자동 검사를 통과한 것만 vision 함수가 공개 상자(forum)로 복사함
-- 신고로 숨기거나 지운 글의 사진은 공개 상자에서 내림(원본은 비공개 상자에 남음). 스위치 app_config forum_att
insert into app_config(k, v) values ('forum_att', '{"on":true}') on conflict (k) do nothing;
insert into ops_secret(k, v) values ('forum_dir', gen_random_uuid()::text) on conflict (k) do nothing;
insert into partners(id, name, kind, domains, utm, active) values ('forum', '이야기 속 링크', 'info', '{}', false, true) on conflict (id) do nothing;

alter table thread_comments add column if not exists title text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'thread_comments_title_check') then
    alter table thread_comments add constraint thread_comments_title_check check (title is null or char_length(title) between 1 and 60);
  end if;
end $$;

create table if not exists forum_att (
  id bigint generated always as identity primary key,
  comment_id bigint not null references thread_comments(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('img', 'pdf', 'link')),
  ord int not null default 0,
  path text unique, name text, w int, h int, bytes int, ai boolean not null default false,
  url text, host text, title text, summary text, thumb text, meta_at timestamptz,
  st text not null default 'wait' check (st in ('wait', 'review', 'live', 'hidden')),
  pub boolean not null default false,
  tries int not null default 0, vision jsonb, vision_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'link') = (url is not null)), check ((kind = 'link') = (path is null)));
create index if not exists forum_att_comment on forum_att(comment_id);
create index if not exists forum_att_user on forum_att(user_id);
create index if not exists forum_att_wait on forum_att(id) where st = 'wait' and kind <> 'link';
create index if not exists forum_att_url on forum_att(url) where url is not null;
alter table forum_att enable row level security;
revoke all on forum_att from anon, authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
  values ('forumin', 'forumin', false, 10485760, '{image/jpeg,image/png,image/webp,application/pdf}'),
         ('forum', 'forum', true, 10485760, '{image/jpeg,image/png,image/webp,application/pdf}') on conflict (id) do nothing;

-- 올리는 사람의 번호가 주소에 드러나지 않게 사람마다 뜻 없는 폴더 이름을 씀
create or replace function _forum_dir(u uuid) returns text language sql stable security definer set search_path to 'public' as $$
  select left(encode(sha256(convert_to(u::text || (select v from ops_secret where k = 'forum_dir'), 'UTF8')), 'hex'), 24) $$;
create or replace function _forum_att_on() returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (v->>'on')::boolean from app_config where k = 'forum_att'), false) $$;
create or replace function forum_dir() returns text language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := me();
begin
  if not _forum_att_on() then raise exception '지금은 파일을 붙일 수 없어요'; end if;
  if not _acct_saved(u) then raise exception '사진과 PDF는 게스트 계정을 받거나 로그인하면 붙일 수 있어요'; end if;
  return _forum_dir(u);
end $$;
-- 저장소 규칙이 부르는 두 함수: 올려도 되는지, 비공개 원본을 봐도 되는지(본인과 운영자)
create or replace function forum_up_ok(p_name text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select auth.uid() is not null and _forum_att_on() and _acct_saved(auth.uid()) and p_name ~ '^[0-9a-f]{24}/[0-9a-z-]{8,60}\.(jpg|png|webp|pdf)$' and split_part(p_name, '/', 1) = _forum_dir(auth.uid())
    and (select count(*) from storage.objects o where o.bucket_id = 'forumin' and o.name like _forum_dir(auth.uid()) || '/%' and o.created_at > now() - interval '1 day') < 60 $$;
create or replace function forum_see(p_name text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select auth.uid() is not null and (split_part(p_name, '/', 1) = _forum_dir(auth.uid()) or coalesce((select is_admin from profiles where id = auth.uid()), false)) $$;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'forumin own insert') then
    create policy "forumin own insert" on storage.objects for insert to authenticated with check (bucket_id = 'forumin' and public.forum_up_ok(name)); end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'forumin own select') then
    create policy "forumin own select" on storage.objects for select to authenticated using (bucket_id = 'forumin' and public.forum_see(name)); end if;
end $$;

-- 화면에 줄 첨부: 통과한 것은 모두에게, 검사 중이거나 숨긴 것은 올린 사람에게만
create or replace function _forum_att(p_cid bigint, u uuid) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', a.id, 'k', a.kind, 'p', a.path, 'n', a.name, 'w', a.w, 'h', a.h, 'b', a.bytes, 'ai', nullif(a.ai, false),
      'u', a.url, 's', a.host, 't', a.title, 'd', a.summary, 'im', a.thumb, 'st', case when a.st = 'live' and (a.pub or a.kind = 'link') then null when a.st = 'live' then 'wait' else a.st end)) order by a.ord, a.id)
  from forum_att a where a.comment_id = p_cid and ((a.st = 'live' and (a.pub or a.kind = 'link')) or a.user_id = u) $$;

create or replace function forum_post(p_body text, p_title text default null, p_tid text default null, p_rid bigint default null, p_pid bigint default null,
  p_parent bigint default null, p_re bigint default null, p_tp text default null, p_att jsonb default '[]'::jsonb, p_ai boolean default false) returns bigint
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); nid bigint; e jsonb; i int := 0; ni int; np int; nl int; k text; pt text; ur text; ho text; o record; b text := btrim(coalesce(p_body, '')); ti text := nullif(btrim(coalesce(p_title, '')), ''); nm text;
begin
  if jsonb_typeof(coalesce(p_att, '[]'::jsonb)) <> 'array' then raise exception '붙인 파일을 읽지 못했어요'; end if;
  p_att := coalesce(p_att, '[]'::jsonb);
  select count(*) filter (where x->>'k' = 'img'), count(*) filter (where x->>'k' = 'pdf'), count(*) filter (where x->>'k' = 'link') into ni, np, nl from jsonb_array_elements(p_att) x;
  if ni + np + nl <> jsonb_array_length(p_att) then raise exception '사진과 PDF, 링크만 붙일 수 있어요'; end if;
  if ni > (case when p_parent is null then 4 else 1 end) then raise exception '%', case when p_parent is null then '사진은 네 장까지 붙여요' else '댓글에는 사진을 한 장만 붙여요' end; end if;
  if np > (case when p_parent is null then 1 else 0 end) then raise exception '%', case when p_parent is null then 'PDF는 하나만 붙여요' else '댓글에는 사진과 링크만 붙일 수 있어요' end; end if;
  if nl > 1 then raise exception '링크는 하나만 붙여요'; end if;
  if ni + np > 0 then
    if not _forum_att_on() then raise exception '지금은 파일을 붙일 수 없어요'; end if;
    if not _acct_saved(u) then raise exception '사진과 PDF는 게스트 계정을 받거나 로그인하면 붙일 수 있어요'; end if;
    if (select count(*) from forum_att where user_id = u and kind <> 'link' and created_at > now() - interval '1 day') + ni + np > 40 then raise exception '오늘은 파일을 충분히 붙였어요. 내일 다시 와 주세요'; end if;
  end if;
  if nl > 0 and (select count(*) from forum_att where user_id = u and kind = 'link' and created_at > now() - interval '1 day') >= 20 then raise exception '오늘은 링크를 충분히 붙였어요. 내일 다시 와 주세요'; end if;
  if p_parent is not null then ti := null; end if;
  if char_length(ti) > 60 then raise exception '제목은 60자까지 적어 주세요'; end if;
  if ti is not null and is_abusive(ti) then raise exception '욕설이나 비속어가 들어간 글은 올릴 수 없어요'; end if;
  if b = '' and ti is not null then b := ti; ti := null; end if;
  if b = '' and p_parent is not null and ni + nl > 0 then b := case when ni > 0 then '사진' else '링크' end; end if;
  nid := forum_put(b, p_tid, p_rid, p_pid, p_parent, p_re, p_tp);
  if ti is not null then update thread_comments set title = ti where id = nid; end if;
  if ni > 0 then
    select q.name into nm from likeness_optout q join thread_comments c on c.id = nid left join people pe on pe.id = c.person_id left join candidates ca on ca.id = c.cand_id where q.name in (pe.name, ca.name) limit 1;
    if nm is not null then raise exception '% 배우 측 요청으로 이 배우의 사진은 붙일 수 없어요', nm; end if;
  end if;
  for e in select x from jsonb_array_elements(p_att) x loop
    k := e->>'k';
    if k = 'link' then
      ur := regexp_replace(btrim(coalesce(e->>'u', '')), '^http://', 'https://', 'i');
      ho := lower(substring(ur from '^https://([A-Za-z0-9.-]+)(?:[/?#]|$)'));
      if ho is null or char_length(ur) > 1000 or ho !~ '\.[a-z][a-z0-9-]+$' or ho ~ '\.(localhost|internal|local|lan|home|corp|intranet|arpa)$' or ur ~ '\s' then raise exception '링크 주소를 다시 확인해 주세요'; end if;
      insert into forum_att(comment_id, user_id, kind, ord, url, host, st) values (nid, u, 'link', i, ur, regexp_replace(ho, '^www\.', ''), 'live');
    else
      pt := e->>'p';
      select ob.metadata->>'mimetype' mt, (ob.metadata->>'size')::int sz into o from storage.objects ob where ob.bucket_id = 'forumin' and ob.name = pt and split_part(pt, '/', 1) = _forum_dir(u);
      if o.mt is null or (k = 'pdf') <> (o.mt = 'application/pdf') then raise exception '파일을 찾지 못했어요. 다시 붙여 주세요'; end if;
      if exists (select 1 from forum_att where path = pt) then raise exception '이미 올린 파일이에요. 다시 붙여 주세요'; end if;
      nm := nullif(left(regexp_replace(coalesce(e->>'n', ''), '[[:cntrl:]<>]', '', 'g'), 80), '');
      if nm is not null and is_abusive(nm) then nm := null; end if;
      insert into forum_att(comment_id, user_id, kind, ord, path, name, w, h, bytes, ai)
        values (nid, u, k, i, pt, case when k = 'pdf' then coalesce(nm, '문서.pdf') end, case when (e->>'w') ~ '^\d{1,5}$' then (e->>'w')::int end, case when (e->>'h') ~ '^\d{1,5}$' then (e->>'h')::int end, o.sz, k = 'img' and coalesce(p_ai, false));
    end if;
    i := i + 1;
  end loop;
  return nid;
end $$;

-- 글 목록과 댓글에 제목(hd)과 첨부(att)를 더함. 지금 서버 정의에 줄만 끼워 넣음
do $$
declare d text; o text;
begin
  d := pg_get_functiondef('public.forum_feed(text,bigint,bigint,text,integer)'::regprocedure);
  if strpos(d, '_forum_att(') = 0 then
    o := d;
    d := replace(d, 'pe.name person, c.body, c.up,', 'pe.name person, c.body, c.title hd, _forum_att(c.id, u) att, c.up,');
    if d = o then raise exception 'forum_feed 1'; end if; o := d;
    d := replace(d, 'concat_ws('' '', c.body, t.title,', 'concat_ws('' '', c.title, c.body, t.title,');
    if d = o then raise exception 'forum_feed 2'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.forum_comments(bigint)'::regprocedure);
  if strpos(d, '_forum_att(') = 0 then
    o := d;
    d := replace(d, 'case when c.deleted then '''' else c.body end body,', 'case when c.deleted then '''' else c.body end body, case when not c.deleted then _forum_att(c.id, auth.uid()) end att,');
    if d = o then raise exception 'forum_comments'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public._job_fill(integer)'::regprocedure);
  if strpos(d, 'forum_att_need') = 0 then
    o := d;
    d := replace(d, '  if (p / 10) % 3 = 0 then', '  perform _job_try(''forum'', $q$select public._cron_call(''vision'', ''{"forum":true,"n":10}'', 140000) where public.forum_att_need()$q$);' || chr(10) || '  if (p / 10) % 3 = 0 then');
    if d = o then raise exception '_job_fill'; end if;
    execute d;
  end if;
end $$;

-- 자동 검사(vision {forum:true})가 쓰는 함수. 서버 전용
create or replace function forum_att_todo(lim int default 10) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('id', a.id, 'kind', a.kind, 'path', a.path, 'name', a.name, 'ai', a.ai, 'title', coalesce(t.title, pe.name, ''), 'body', left(concat_ws(' ', c.title, c.body), 200)) x
    from forum_att a join thread_comments c on c.id = a.comment_id left join topics t on t.id = c.topic_id left join people pe on pe.id = c.person_id
    where a.st = 'wait' and a.kind <> 'link' and a.tries < 5 and not c.deleted order by a.tries, a.id limit least(greatest(lim, 1), 20)) z $$;
create or replace function forum_att_set(p_id bigint, p_verdict text, p_res jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
declare a forum_att;
begin
  if p_verdict not in ('ok', 'block', 'review', 'fail') then raise exception 'bad verdict'; end if;
  update forum_att set tries = tries + 1, vision = p_res || jsonb_build_object('verdict', p_verdict), vision_at = now(),
    st = case when st <> 'wait' then st when p_verdict = 'ok' then 'live' when p_verdict = 'block' then 'hidden' when p_verdict = 'review' or tries >= 4 then 'review' else st end
  where id = p_id returning * into a;
  if a.id is null then return; end if;
  if p_verdict = 'block' and a.st = 'hidden' then
    insert into notices(user_id, kind, body, link) values (a.user_id, 'fanart', '이야기에 붙인 ' || case when a.kind = 'pdf' then 'PDF가' else '사진이' end || ' 운영 기준에 맞지 않아 보이지 않게 했어요. 글은 그대로 있어요', '#talk');
  elsif a.st = 'review' and not exists (select 1 from notices n join profiles p on p.id = n.user_id where p.is_admin and n.kind = 'report' and n.link = 'admin.html#fanart' and n.created_at > now() - interval '1 day') then
    insert into notices(user_id, kind, body, link) select id, 'report', '이야기에 붙인 파일 중 직접 봐야 할 것이 있어요', 'admin.html#fanart' from profiles where is_admin;
  end if;
end $$;
-- 공개 상자를 맞춤: 올릴 것(cp), 내릴 것(rm), 글이 되지 못했거나 계정이 지워져 주인이 없는 파일(orph, 하루 지난 것)
create or replace view _forum_att_want with (security_invoker = true) as
  select a.id, a.path, a.pub, (a.st = 'live' and not c.deleted and not coalesce(q.deleted, false)) want
  from forum_att a join thread_comments c on c.id = a.comment_id left join thread_comments q on q.id = c.parent_id where a.kind <> 'link';
revoke all on _forum_att_want from anon, authenticated;
create or replace function forum_att_sync(lim int default 40) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('cp', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'path', path)), '[]') from (select * from _forum_att_want where want and not pub limit lim) a),
    'rm', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'path', path)), '[]') from (select * from _forum_att_want where pub and not want limit lim) b),
    'orph', (select coalesce(jsonb_agg(jsonb_build_object('b', bucket_id, 'path', name)), '[]') from (select o.bucket_id, o.name from storage.objects o where o.bucket_id in ('forum', 'forumin') and o.created_at < now() - interval '1 day'
      and not exists (select 1 from forum_att f where f.path = o.name) limit lim) c)) $$;
create or replace function forum_att_pub(p_id bigint, p_on boolean) returns void language sql security definer set search_path to 'public' as $$ update forum_att set pub = p_on where id = p_id $$;
create or replace function forum_att_need() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from forum_att a join thread_comments c on c.id = a.comment_id where a.st = 'wait' and a.kind <> 'link' and a.tries < 5 and not c.deleted)
    or exists (select 1 from _forum_att_want where want <> pub)
    or exists (select 1 from storage.objects o where o.bucket_id in ('forum', 'forumin') and o.created_at < now() - interval '1 day' and not exists (select 1 from forum_att f where f.path = o.name)) $$;
create or replace function forum_link_ok(p_url text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from forum_att a join thread_comments c on c.id = a.comment_id where a.url = p_url and a.st = 'live' and not c.deleted) $$;

-- 운영자 화면(팬 포스터 검토 탭 아래)
create or replace function forum_att_admin() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform op_check();
  return coalesce((select jsonb_agg(z) from (select a.id, a.kind, a.path, a.name, a.url, a.st, a.ai, a.vision, a.created_at at, p.nickname nick, t.title, left(concat_ws(' ', c.title, c.body), 160) body
    from forum_att a join thread_comments c on c.id = a.comment_id left join topics t on t.id = c.topic_id left join profiles p on p.id = a.user_id
    where a.st in ('review', 'hidden') or a.created_at > now() - interval '3 days' order by a.st = 'review' desc, a.created_at desc limit 100) z), '[]'::jsonb);
end $$;
create or replace function forum_att_admin_set(p_id bigint, p_st text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform op_check();
  if p_st not in ('live', 'hidden') then raise exception '상태 값이 올바르지 않아요'; end if;
  update forum_att set st = p_st where id = p_id;
end $$;

do $$ declare f text; begin
  foreach f in array array['_forum_dir(uuid)','_forum_att_on()','_forum_att(bigint,uuid)','forum_att_todo(int)','forum_att_set(bigint,text,jsonb)','forum_att_sync(int)','forum_att_pub(bigint,boolean)','forum_att_need()','forum_link_ok(text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated'; execute 'grant execute on function public.' || f || ' to service_role'; end loop;
  foreach f in array array['forum_dir()','forum_up_ok(text)','forum_see(text)','forum_post(text,text,text,bigint,bigint,bigint,bigint,text,jsonb,boolean)','forum_att_admin()','forum_att_admin_set(bigint,text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated, service_role'; end loop;
end $$;
