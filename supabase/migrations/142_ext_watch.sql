-- 142 바깥 화제 모니터링(12/1 David 요청): 유튜브, 레딧, 검색 API로 판과 관련된 바깥 글과 영상(AI 실사화 영상, 팬 캐스팅 등)을 모아
-- 운영자 검수 대기열에 올리고, 승인한 것만 그 판의 "SNS에서 본 가상 캐스팅"에 "광장 추천" 링크로 붙임.
-- 원칙: 파일 직링크나 커뮤니티 재업로드가 아니라 원작자 게시물 주소만. 이미지와 영상은 저장하지 않음(썸네일은 원래 주소)

create table if not exists public.watch_term (
  id bigserial primary key, topic_id text references public.topics(id) on delete cascade,
  q text not null check (char_length(q) between 2 and 80), on_ boolean not null default true,
  created_at timestamptz not null default now(), unique (topic_id, q));
alter table public.watch_term enable row level security;

create table if not exists public.watch_state (topic_id text primary key references public.topics(id) on delete cascade, last_at timestamptz not null default now(), runs int not null default 0);
alter table public.watch_state enable row level security;

create table if not exists public.ext_cand (
  id bigserial primary key, url text not null unique, site text not null, title text not null default '', author text not null default '',
  thumb text, published_at timestamptz, views bigint, likes bigint, score numeric not null default 0,
  topic_id text references public.topics(id) on delete set null, q text not null default '', src text not null default '',
  ai_guess boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  link_id bigint, found_at timestamptz not null default now(), seen_at timestamptz not null default now(), decided_at timestamptz);
create index if not exists ext_cand_pending on public.ext_cand (status, score desc);
alter table public.ext_cand enable row level security;

alter table public.topic_link add column if not exists pick boolean not null default false;

-- 수집 함수가 부르는 대상: 열린 판 가운데 오래 안 본 것, 활동 많은 것 먼저 + 운영자가 넣은 추가 검색어
create or replace function public.watch_targets(n int default 12) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with t as (
    select tp.id, tp.title, coalesce(nullif(tp.work->>'title', ''), tp.title) wt, tp.cat,
      (select string_agg(distinct regexp_replace(ro.ch, '\s*\(.*\)$', ''), '|') from (select ch from roles where topic_id = tp.id order by id limit 2) ro) chs,
      coalesce(ws.last_at, 'epoch'::timestamptz) last_at,
      (select count(*) from votes v join roles r on r.id = v.role_id where r.topic_id = tp.id and v.created_at > now() - interval '14 days') act,
      exists (select 1 from watch_term w where w.topic_id = tp.id and w.on_) has_term
    from topics tp left join watch_state ws on ws.topic_id = tp.id
    where tp.opens_at <= now() and tp.closed_at is null)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'wt', wt, 'cat', cat, 'chs', chs,
      'terms', (select coalesce(jsonb_agg(q), '[]'::jsonb) from watch_term w where w.topic_id = t.id and w.on_)) order by k), '[]'::jsonb)
  from (select *, row_number() over (order by has_term desc, last_at < now() - interval '3 days' desc, act desc, last_at) k from t) t where k <= least(greatest(n, 1), 40)
$$;
revoke execute on function public.watch_targets(int) from public, anon, authenticated;

-- 수집 결과 넣기(서비스 키 전용). 이미 판정한 주소는 숫자만 갱신
create or replace function public.watch_put(rows jsonb, tids text[]) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; s jsonb; n_up int := 0; t text;
begin
  for r in select * from jsonb_array_elements(coalesce(rows, '[]'::jsonb)) loop
    s := sns_url(r->>'url'); if s is null and r->>'site' in ('reddit','web') then s := jsonb_build_object('site', r->>'site', 'url', r->>'url'); end if;
    if s is null then continue; end if;
    insert into ext_cand(url, site, title, author, thumb, published_at, views, likes, score, topic_id, q, src, ai_guess)
    values (s->>'url', s->>'site', left(coalesce(r->>'title', ''), 200), left(coalesce(r->>'author', ''), 80), nullif(r->>'thumb', ''),
      nullif(r->>'at', '')::timestamptz, nullif(r->>'views', '')::bigint, nullif(r->>'likes', '')::bigint, coalesce((r->>'score')::numeric, 0),
      nullif(r->>'tid', ''), left(coalesce(r->>'q', ''), 120), coalesce(r->>'src', ''), coalesce((r->>'ai')::boolean, false))
    on conflict (url) do update set views = coalesce(excluded.views, ext_cand.views), likes = coalesce(excluded.likes, ext_cand.likes),
      score = greatest(ext_cand.score, excluded.score), seen_at = now(), thumb = coalesce(ext_cand.thumb, excluded.thumb);
    n_up := n_up + 1;
  end loop;
  foreach t in array coalesce(tids, '{}') loop
    insert into watch_state(topic_id) values (t) on conflict (topic_id) do update set last_at = now(), runs = watch_state.runs + 1;
  end loop;
  return jsonb_build_object('rows', n_up, 'pending', (select count(*) from ext_cand where status = 'pending'));
end $$;
revoke execute on function public.watch_put(jsonb, text[]) from public, anon, authenticated;

-- 운영자 검수 화면
create or replace function public.ext_admin(st text default 'pending', lim int default 60) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when op_check() is null then null else (
    select jsonb_build_object('items', coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'url', c.url, 'site', c.site, 'title', c.title, 'author', c.author, 'thumb', c.thumb,
      'at', c.published_at, 'views', c.views, 'likes', c.likes, 'score', round(c.score), 'tid', c.topic_id, 'topic', tp.title, 'q', c.q, 'src', c.src, 'ai', c.ai_guess,
      'status', c.status, 'found', c.found_at) order by c.score desc, c.found_at desc), '[]'::jsonb),
      'topics', (select jsonb_agg(jsonb_build_object('id', id, 't', title) order by title) from topics where opens_at <= now() and closed_at is null),
      'terms', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'tid', w.topic_id, 't', tp2.title, 'q', w.q, 'on', w.on_) order by w.id desc), '[]'::jsonb) from watch_term w left join topics tp2 on tp2.id = w.topic_id),
      'counts', (select jsonb_object_agg(status, n) from (select status, count(*) n from ext_cand group by 1) z))
    from (select * from ext_cand where status = st order by score desc, found_at desc limit least(greatest(lim, 1), 200)) c left join topics tp on tp.id = c.topic_id) end
$$;
grant execute on function public.ext_admin(text, int) to authenticated;

create or replace function public.ext_admin_set(cid bigint, st text, tid text default null, is_ai boolean default null, note text default '') returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := op_check(); c ext_cand; s jsonb; lid bigint;
begin
  select * into c from ext_cand where id = cid; if c.id is null then raise exception '후보를 찾지 못했어요'; end if;
  if st = 'rejected' then update ext_cand set status = 'rejected', decided_at = now() where id = cid; return jsonb_build_object('ok', true); end if;
  if st <> 'approved' then raise exception '상태 값이 올바르지 않아요'; end if;
  tid := coalesce(nullif(tid, ''), c.topic_id);
  if tid is null or not exists (select 1 from topics where id = tid and opens_at <= now()) then raise exception '붙일 판을 골라 주세요'; end if;
  s := sns_url(c.url); if s is null then raise exception '판에는 Threads, 인스타그램, X, 유튜브, 틱톡 원 게시물만 붙일 수 있어요'; end if;
  insert into topic_link(topic_id, user_id, url, host, note, ai, pick, title, thumb, meta_at)
  values (tid, u, s->>'url', s->>'site', left(coalesce(note, ''), 80), coalesce(is_ai, c.ai_guess), true, nullif(c.title, ''), c.thumb, now())
  on conflict (topic_id, url) do update set status = 'live', pick = true, ai = excluded.ai, note = case when excluded.note <> '' then excluded.note else topic_link.note end
  returning id into lid;
  update ext_cand set status = 'approved', topic_id = tid, link_id = lid, decided_at = now() where id = cid;
  return jsonb_build_object('ok', true, 'link', lid);
end $$;
grant execute on function public.ext_admin_set(bigint, text, text, boolean, text) to authenticated;

create or replace function public.watch_term_set(tid text, q text, on_ boolean default true) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform op_check(); q := btrim(coalesce(q, ''));
  if char_length(q) < 2 then raise exception '검색어를 적어 주세요'; end if;
  insert into watch_term(topic_id, q, on_) values (nullif(tid, ''), q, on_) on conflict (topic_id, q) do update set on_ = excluded.on_;
end $$;
grant execute on function public.watch_term_set(text, text, boolean) to authenticated;

-- 판의 링크 목록에 "광장 추천" 표시
do $$ declare d text := pg_get_functiondef('public.link_feed'::regproc); begin
  if position('''pick''' in d) > 0 then return; end if;
  d := replace(d, '''ai'', l.ai,', '''ai'', l.ai, ''pick'', l.pick,');
  if position('''pick''' in d) = 0 then raise exception 'link_feed anchor missing'; end if;
  execute d; end $$;

-- GTA 6 판 추가 검색어(12/1 David가 짚은 흐름)
insert into watch_term(topic_id, q) values ('aug52189', 'GTA 6 Ryan Gosling'), ('aug52189', 'GTA 6 live action trailer'), ('aug52189', 'GTA 6 실사화')
on conflict do nothing;
