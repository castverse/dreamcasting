-- 126 팬 콘텐츠 정책(11/30 David 결정): 우리는 실존 배우 얼굴 이미지를 만들지 않음.
-- 1) SNS 글 링크 붙이기: 이미지는 가져오지도 저장하지도 않고, 링크와 한마디만. 이동은 go 함수로 기록
-- 2) 팬아트 업로드 유지 + 강화: AI 이미지는 신고 2건이면 숨김, 배우 측 요청 시 그 배우가 들어간 팬아트 전부 숨김(likeness_optout)

-- ---------- 1) SNS 링크 ----------
insert into partners(id, name, kind, domains, utm) values
  ('threads', 'Threads', 'info', array['threads.com','www.threads.com','threads.net','www.threads.net'], false),
  ('tiktok', 'TikTok', 'info', array['tiktok.com','www.tiktok.com','m.tiktok.com','vt.tiktok.com'], false)
on conflict (id) do nothing;

create table if not exists public.topic_link (
  id bigserial primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  url text not null, host text not null, note text not null default '',
  ai boolean not null default false,
  likes int not null default 0, reports int not null default 0,
  status text not null default 'live' check (status in ('live','hidden','removed')),
  created_at timestamptz not null default now(),
  unique (topic_id, url)
);
alter table public.topic_link enable row level security;
create table if not exists public.topic_link_report (user_id uuid not null references public.profiles(id) on delete cascade, link_id bigint not null references public.topic_link(id) on delete cascade,
  reason text not null default '', created_at timestamptz not null default now(), primary key (user_id, link_id));
alter table public.topic_link_report enable row level security;

-- 허용 SNS 주소만(https, 정해진 도메인, 추적 파라미터 제거)
create or replace function public.sns_url(u text) returns jsonb language plpgsql immutable set search_path to 'public' as $$
declare m text[]; host text; rest text; site text;
begin
  m := regexp_match(btrim(coalesce(u,'')), '^https://([A-Za-z0-9.-]+)(/[^\s?#]*)?');
  if m is null then return null; end if;
  host := lower(m[1]); rest := coalesce(m[2], '/');
  site := case
    when host in ('threads.com','www.threads.com','threads.net','www.threads.net') then 'threads'
    when host in ('instagram.com','www.instagram.com') then 'instagram'
    when host in ('x.com','www.x.com','twitter.com','www.twitter.com','mobile.twitter.com') then 'xcom'
    when host in ('youtube.com','www.youtube.com','m.youtube.com','youtu.be') then 'youtube'
    when host in ('tiktok.com','www.tiktok.com','m.tiktok.com','vt.tiktok.com') then 'tiktok'
  end;
  if site is null or length(rest) < 3 then return null; end if;
  -- 유튜브 watch 주소는 v 값만 살림
  if site = 'youtube' and rest = '/watch' then
    m := regexp_match(u, '[?&]v=([A-Za-z0-9_-]{6,20})'); if m is null then return null; end if;
    return jsonb_build_object('site', site, 'url', 'https://www.youtube.com/watch?v=' || m[1]);
  end if;
  return jsonb_build_object('site', site, 'url', 'https://' || host || rest);
end $$;

create or replace function public.link_add(tid text, u text, note text, is_ai boolean default false) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare me_ uuid := auth.uid(); s jsonb; id_ bigint;
begin
  if me_ is null or not exists (select 1 from profiles where id = me_) then raise exception '로그인하고 붙여 주세요'; end if;
  if not exists (select 1 from topics where id = tid and opens_at <= now()) then raise exception '열린 판에만 붙일 수 있어요'; end if;
  s := sns_url(u);
  if s is null then raise exception 'Threads, 인스타그램, X, 유튜브, 틱톡 글 주소만 붙일 수 있어요'; end if;
  note := left(btrim(coalesce(note, '')), 80);
  if text_bad(note) is not null then raise exception '한마디에 쓸 수 없는 말이 있어요'; end if;
  if (select count(*) from topic_link where user_id = me_ and created_at > now() - interval '1 day') >= 5 then raise exception '링크는 하루 5개까지 붙일 수 있어요'; end if;
  if exists (select 1 from topic_link where topic_id = tid and url = s->>'url' and status <> 'removed') then raise exception '이미 누가 붙인 글이에요'; end if;
  -- 글쓴이가 내린 링크는 다른 사람이 다시 붙일 수 있음(신고로 숨겨진 것은 안 됨)
  insert into topic_link(topic_id, user_id, url, host, note, ai) values (tid, me_, s->>'url', s->>'site', note, coalesce(is_ai, false))
  on conflict (topic_id, url) do update set user_id = excluded.user_id, note = excluded.note, ai = excluded.ai, status = 'live', reports = 0, created_at = now()
  returning id into id_;
  return jsonb_build_object('id', id_, 'site', s->>'site');
end $$;
grant execute on function public.link_add(text, text, text, boolean) to authenticated;

create or replace function public.link_feed(tid text, lim int default 20) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x order by (x->>'at') desc), '[]'::jsonb) from (
    select jsonb_build_object('id', l.id, 'url', l.url, 'site', l.host, 'note', l.note, 'ai', l.ai, 'at', l.created_at,
      'nick', coalesce(p.nickname, '익명'), 'mine', l.user_id = auth.uid()) x
    from topic_link l left join profiles p on p.id = l.user_id
    where l.topic_id = tid and l.status = 'live' order by l.created_at desc limit least(greatest(lim, 1), 50)) z
$$;
grant execute on function public.link_feed(text, int) to anon, authenticated;

create or replace function public.link_report(lid bigint, why text) returns void language plpgsql security definer set search_path to 'public' as $$
declare me_ uuid := auth.uid();
begin
  if me_ is null then raise exception '로그인하고 신고해 주세요'; end if;
  insert into topic_link_report(user_id, link_id, reason) values (me_, lid, left(coalesce(why, ''), 200)) on conflict do nothing;
  update topic_link set reports = (select count(*) from topic_link_report where link_id = lid),
    status = case when status = 'live' and (select count(*) from topic_link_report where link_id = lid) >= 3 then 'hidden' else status end
  where id = lid;
end $$;
grant execute on function public.link_report(bigint, text) to authenticated;

create or replace function public.link_remove(lid bigint) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  update topic_link set status = 'removed' where id = lid and user_id = auth.uid();
  if not found then perform op_check(); update topic_link set status = 'removed' where id = lid; end if;
end $$;
grant execute on function public.link_remove(bigint) to authenticated;

-- ---------- 2) 팬아트 강화 ----------
create table if not exists public.likeness_optout (
  name text primary key, note text not null default '', created_at timestamptz not null default now()
);
alter table public.likeness_optout enable row level security;

-- AI 이미지는 신고 2건이면 숨김(그 외 3건)
create or replace function public.fanart_report(aid bigint, why text) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me();
begin
  insert into fan_art_report(user_id, art_id, reason) values (u, aid, left(coalesce(why,''), 200)) on conflict do nothing;
  update fan_art set reports = (select count(*) from fan_art_report where art_id = aid),
    status = case when status = 'live' and (select count(*) from fan_art_report where art_id = aid) >= case when ai then 2 else 3 end then 'hidden' else status end
  where id = aid;
end $$;
grant execute on function public.fanart_report(bigint,text) to authenticated;

-- 배우 측 요청: 이름을 올리면 그 배우가 픽에 들어간 팬아트를 모두 숨기고, 앞으로 올리는 것도 막음
create or replace function public.likeness_optout_set(nm text, note text default '') returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  perform op_check();
  insert into likeness_optout(name, note) values (btrim(nm), coalesce(note, '')) on conflict (name) do update set note = excluded.note;
  update fan_art a set status = 'hidden' where a.status = 'live' and exists (select 1 from jsonb_array_elements(a.picks) e where e->>'name' = btrim(nm));
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.likeness_optout_set(text, text) from public, anon;

create or replace function public.fanart_post(tid text, fpath text, cap text, is_ai boolean, agree boolean) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); pk jsonb; id_ bigint; blk text;
begin
  if not coalesce(agree, false) then raise exception '올리기 전 안내에 동의해 주세요'; end if;
  if fpath is null or split_part(fpath, '/', 1) <> u::text then raise exception '파일 경로가 올바르지 않아요'; end if;
  if not exists(select 1 from storage.objects where bucket_id = 'fanart' and name = fpath) then raise exception '파일을 찾지 못했어요. 다시 올려 주세요'; end if;
  pk := fanart_picks(tid, u);
  if pk is null then raise exception '이 작품의 모든 배역을 고른 뒤 올릴 수 있어요'; end if;
  select o.name into blk from likeness_optout o where exists (select 1 from jsonb_array_elements(pk) e where e->>'name' = o.name) limit 1;
  if blk is not null then raise exception '% 배우 측 요청으로 이 배우가 들어간 팬 포스터는 올릴 수 없어요', blk; end if;
  if (select count(*) from fan_art where user_id = u and created_at > now() - interval '1 day') >= 3 then raise exception '팬 포스터는 하루 3장까지 올릴 수 있어요'; end if;
  insert into fan_art(user_id, topic_id, path, caption, ai, picks) values (u, tid, fpath, left(trim(coalesce(cap,'')), 100), coalesce(is_ai, false), pk) returning id into id_;
  insert into events(kind, user_id, topic_id) values ('fanart_post', u, tid);
  return id_;
end $$;
grant execute on function public.fanart_post(text,text,text,boolean,boolean) to authenticated;
