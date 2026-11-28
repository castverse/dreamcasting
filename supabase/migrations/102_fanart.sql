-- 102 팬 포스터: 내 팀 캐스팅을 끝낸 유저가 직접 만든 포스터를 올리고, 공감(하트)과 공유
-- 우리는 이미지를 만들지 않음(실존 배우 얼굴 합성 금지 원칙 유지). 유저 업로드는 동의 체크, AI 표시, 신고 3건이면 자동 숨김, 운영자 검토
-- 파일: Storage 버킷 fanart(공개 읽기, 본인 폴더에만 올리기/지우기, 6MB, jpeg/png/webp). 기록 쓰기는 RPC로만
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('fanart', 'fanart', true, 6291456, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "fanart own insert" on storage.objects;
create policy "fanart own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'fanart' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fanart own delete" on storage.objects;
create policy "fanart own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'fanart' and (storage.foldername(name))[1] = auth.uid()::text);

create table if not exists fan_art (
  id bigserial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  topic_id text not null references topics(id) on delete cascade,
  path text not null unique,
  caption text not null default '',
  ai boolean not null default false,
  picks jsonb not null default '[]',
  likes int not null default 0,
  reports int not null default 0,
  status text not null default 'live' check (status in ('live','hidden','removed')),
  created_at timestamptz not null default now()
);
create index if not exists fan_art_topic on fan_art(topic_id, status, likes desc);
create table if not exists fan_art_like (user_id uuid not null references profiles(id) on delete cascade, art_id bigint not null references fan_art(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_id, art_id));
create table if not exists fan_art_report (user_id uuid not null references profiles(id) on delete cascade, art_id bigint not null references fan_art(id) on delete cascade, reason text not null default '', created_at timestamptz not null default now(), primary key (user_id, art_id));
alter table fan_art enable row level security;
alter table fan_art_like enable row level security;
alter table fan_art_report enable row level security;

-- 이 작품의 투표 중인 배역을 모두 골랐는지(후보 표 또는 대체 불가)와 내 픽 목록
create or replace function public.fanart_picks(tid text, u uuid) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when count(*) > 0 and bool_and(v.candidate_id is not null or k.role_id is not null)
    then coalesce(jsonb_agg(jsonb_build_object('ch', r.ch, 'name', coalesce(c.name, r.orig), 'keep', k.role_id is not null) order by r.pos), '[]') end
  from roles r left join votes v on v.role_id = r.id and v.user_id = u left join candidates c on c.id = v.candidate_id
    left join role_keep k on k.role_id = r.id and k.user_id = u
  where r.topic_id = tid and r.slot is not null and r.stage in ('dream','rumor')
$$;
revoke execute on function public.fanart_picks(text,uuid) from public, anon, authenticated;

create or replace function public.fanart_post(tid text, fpath text, cap text, is_ai boolean, agree boolean) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); pk jsonb; id_ bigint;
begin
  if not coalesce(agree, false) then raise exception '올리기 전 안내에 동의해 주세요'; end if;
  if fpath is null or split_part(fpath, '/', 1) <> u::text then raise exception '파일 경로가 올바르지 않아요'; end if;
  if not exists(select 1 from storage.objects where bucket_id = 'fanart' and name = fpath) then raise exception '파일을 찾지 못했어요. 다시 올려 주세요'; end if;
  pk := fanart_picks(tid, u);
  if pk is null then raise exception '이 작품의 모든 배역을 고른 뒤 올릴 수 있어요'; end if;
  if (select count(*) from fan_art where user_id = u and created_at > now() - interval '1 day') >= 3 then raise exception '팬 포스터는 하루 3장까지 올릴 수 있어요'; end if;
  insert into fan_art(user_id, topic_id, path, caption, ai, picks) values (u, tid, fpath, left(trim(coalesce(cap,'')), 100), coalesce(is_ai, false), pk) returning id into id_;
  insert into events(kind, user_id, topic_id) values ('fanart_post', u, tid);
  return id_;
end $$;
grant execute on function public.fanart_post(text,text,text,boolean,boolean) to authenticated;

-- 목록: srt hot(공감순) | new(최신순). tid 없으면 전체
create or replace function public.fanart_feed(tid text default null, srt text default 'hot', lim int default 24, off int default 0) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('id', a.id, 'tid', a.topic_id, 'title', t.title, 'path', a.path, 'cap', a.caption, 'ai', a.ai, 'picks', a.picks, 'likes', a.likes,
      'nick', coalesce(p.nickname, '익명'), 'at', a.created_at, 'mine', a.user_id = auth.uid(),
      'liked', exists(select 1 from fan_art_like l where l.art_id = a.id and l.user_id = auth.uid())) x
    from fan_art a join topics t on t.id = a.topic_id left join profiles p on p.id = a.user_id
    where a.status = 'live' and (tid is null or a.topic_id = tid)
    order by case when srt = 'new' then 0 else a.likes end desc, a.created_at desc
    limit least(greatest(lim, 1), 60) offset greatest(off, 0)) z
$$;
grant execute on function public.fanart_feed(text,text,int,int) to anon, authenticated;

create or replace function public.fanart_like(aid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); a fan_art; on_ boolean;
begin
  select * into a from fan_art where id = aid and status = 'live';
  if a.id is null then raise exception '포스터를 찾지 못했어요'; end if;
  if a.user_id = u then raise exception '내 포스터에는 공감할 수 없어요'; end if;
  if exists(select 1 from fan_art_like where user_id = u and art_id = aid) then
    delete from fan_art_like where user_id = u and art_id = aid; on_ := false;
  else
    insert into fan_art_like(user_id, art_id) values (u, aid); on_ := true;
  end if;
  update fan_art set likes = (select count(*) from fan_art_like where art_id = aid) where id = aid returning * into a;
  return jsonb_build_object('likes', a.likes, 'liked', on_);
end $$;
grant execute on function public.fanart_like(bigint) to authenticated;

create or replace function public.fanart_report(aid bigint, why text) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me();
begin
  insert into fan_art_report(user_id, art_id, reason) values (u, aid, left(coalesce(why,''), 200)) on conflict do nothing;
  update fan_art set reports = (select count(*) from fan_art_report where art_id = aid),
    status = case when status = 'live' and (select count(*) from fan_art_report where art_id = aid) >= 3 then 'hidden' else status end
  where id = aid;
end $$;
grant execute on function public.fanart_report(bigint,text) to authenticated;

-- 내가 올린 것 지우기(파일은 화면에서 Storage로 지움)
create or replace function public.fanart_remove(aid bigint) returns text language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); p text;
begin
  update fan_art set status = 'removed' where id = aid and user_id = u returning path into p;
  if p is null then raise exception '내 포스터만 지울 수 있어요'; end if;
  return p;
end $$;
grant execute on function public.fanart_remove(bigint) to authenticated;

-- 운영: 신고되었거나 숨겨진 포스터 검토
create or replace function public.fanart_admin() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform op_check();
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'tid', a.topic_id, 'title', t.title, 'path', a.path, 'cap', a.caption, 'ai', a.ai, 'status', a.status,
      'reports', a.reports, 'likes', a.likes, 'at', a.created_at, 'nick', p.nickname,
      'why', (select jsonb_agg(r.reason) from fan_art_report r where r.art_id = a.id)) order by a.status = 'hidden' desc, a.reports desc, a.created_at desc)
    from fan_art a join topics t on t.id = a.topic_id left join profiles p on p.id = a.user_id
    where a.status <> 'removed' and (a.reports > 0 or a.status = 'hidden' or a.created_at > now() - interval '3 days')), '[]'::jsonb);
end $$;
create or replace function public.fanart_admin_set(aid bigint, st text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform op_check();
  if st not in ('live','hidden','removed') then raise exception '상태 값이 올바르지 않아요'; end if;
  update fan_art set status = st where id = aid;
  if st = 'live' then delete from fan_art_report where art_id = aid; update fan_art set reports = 0 where id = aid; end if;
end $$;
revoke execute on function public.fanart_admin() from anon;
revoke execute on function public.fanart_admin_set(bigint,text) from anon;
