-- 384 작품 포스터는 출연자가 많이 나오는 공식 포스터 먼저 (12/22 David)
-- 고르는 일은 tools/poster_pick.py(얼굴 수만 셈), 여기는 고른 값을 보관하고 작품 표마다 같은 포스터가 되게 맞춤.
-- 끄기: update app_config set v='{"on":false}' where k='poster_pick'  (새로 들어오는 값에 더 적용하지 않음)
-- 지난 포스터로 되돌리기: down/384_poster_pick.down.sql
set lock_timeout = '3s';
create table if not exists poster_pick(
  key text primary key,                 -- 'tv:123', 'movie:123'
  path text,                            -- 고른 포스터(/abc.jpg). null이면 지금 포스터 그대로
  n smallint not null default 0,        -- 고른 포스터의 얼굴 수
  cur text,                             -- 처음 있던 포스터(되돌리기용)
  src text not null default 'auto' check (src in ('auto','manual')),  -- manual은 사람이 고른 것이라 자동으로 덮지 않음
  at timestamptz not null default now());
alter table poster_pick enable row level security;
revoke all on poster_pick from public, anon, authenticated;
-- 바꾸기 전 줄마다의 포스터(표마다 처음 값이 다를 수 있음). 되돌리기용
create table if not exists poster_pick_old(t text, id text, old text, primary key(t, id));
alter table poster_pick_old enable row level security;
revoke all on poster_pick_old from public, anon, authenticated;
insert into app_config(k, v) values ('poster_pick', '{"on":false}') on conflict (k) do nothing;

-- 여러 작품의 고른 포스터 {key: path}. 바뀐 것만
create or replace function public.poster_paths(ks text[]) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_object_agg(p.key, p.path), '{}'::jsonb) from poster_pick p
  where p.key = any(ks) and p.path is not null
    and coalesce((select (v->>'on')::boolean from app_config where k = 'poster_pick'), false) $$;
revoke all on function public.poster_paths(text[]) from public, anon, authenticated;
grant execute on function public.poster_paths(text[]) to service_role;

-- 주소의 파일 이름만 바꿈(크기는 그대로). TMDB 주소나 /파일 모양이 아니면(IGDB 표지 등) 그대로, 비어 있으면 mk로 채움
create or replace function public._poster_swap(u text, p text, mk text default null) returns text
language sql immutable set search_path to 'public' as $$
  select case when p is null then u
    when coalesce(u,'') = '' then coalesce(mk || p, u)
    when u ~ '^https://image\.tmdb\.org/t/p/[a-z0-9]+/' then regexp_replace(u, '/[^/]+$', p)
    when u ~ '^/[^/]+$' then p else u end $$;

-- 작품 표에 새로 들어오거나 다시 채워지는 포스터를 고른 포스터로
create or replace function public._poster_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare k0 text; p text; u text;
begin
  if tg_table_name = 'topics' then k0 := topic_tmdb_key(new.work);
  elsif tg_table_name = 'ott_top10' then k0 := new.tkey;
  elsif tg_table_name = 'film_type' then k0 := new.wkey;
  elsif tg_table_name = 'tmdb_cache' then k0 := substr(new.k, 3);
  else k0 := new.key; end if;
  if k0 is null then return new; end if;
  p := poster_paths(array[k0])->>k0;
  if p is null then return new; end if;
  if tg_table_name = 'topics' then
    u := _poster_swap(new.work->>'poster', p, 'https://image.tmdb.org/t/p/w342');
    if u is distinct from new.work->>'poster' then new.work := jsonb_set(new.work, '{poster}', to_jsonb(u)); end if;
  elsif tg_table_name = 'tmdb_cache' then new.url := _poster_swap(new.url, p);
  elsif tg_table_name = 'ip_work' then new.poster := _poster_swap(new.poster, p, '');
  else new.poster := _poster_swap(new.poster, p, 'https://image.tmdb.org/t/p/w342'); end if;
  return new;
end $$;
drop trigger if exists poster_pick_t on topics;
create trigger poster_pick_t before insert or update of work on topics for each row execute function _poster_trg();
drop trigger if exists poster_pick_t on ip_work;
create trigger poster_pick_t before insert or update of poster on ip_work for each row execute function _poster_trg();
drop trigger if exists poster_pick_t on now_titles;
create trigger poster_pick_t before insert or update of poster on now_titles for each row execute function _poster_trg();
drop trigger if exists poster_pick_t on ott_top10;
create trigger poster_pick_t before insert or update of poster, tkey on ott_top10 for each row execute function _poster_trg();
drop trigger if exists poster_pick_t on film_type;
create trigger poster_pick_t before insert or update of poster on film_type for each row execute function _poster_trg();
drop trigger if exists poster_pick_t on tmdb_cache;
create trigger poster_pick_t before insert or update of url on tmdb_cache for each row when (new.k like 'k:%') execute function _poster_trg();

-- 이미 들어 있는 줄에 반영(위 트리거가 실제 값을 바꿈). 바뀐 작품 줄 수
create or replace function public._poster_apply(ks text[]) returns int
language plpgsql security definer set search_path to 'public' as $$
declare m jsonb := poster_paths(ks); a text[]; c int; n int := 0;
begin
  select array_agg(k) into a from jsonb_object_keys(m) k;
  if a is null then return 0; end if;
  insert into poster_pick_old(t, id, old)
    select 'topics', t.id::text, t.work->>'poster' from topics t where topic_tmdb_key(t.work) = any(a)
    union all select 'ip_work', w.key, w.poster from ip_work w where w.key = any(a)
    union all select 'now_titles', w.key, max(w.poster) from now_titles w where w.key = any(a) group by w.key
    union all select 'ott_top10', w.tkey, max(w.poster) from ott_top10 w where w.tkey = any(a) group by w.tkey
    union all select 'film_type', w.wkey, max(w.poster) from film_type w where w.wkey = any(a) group by w.wkey
    union all select 'tmdb_cache', substr(w.k, 3), w.url from tmdb_cache w where w.k in (select 'k:' || x from unnest(a) x)
    on conflict do nothing;
  update topics t set work = t.work where topic_tmdb_key(t.work) = any(a)
    and _poster_swap(t.work->>'poster', m->>topic_tmdb_key(t.work), 'x') is distinct from t.work->>'poster';
  get diagnostics c = row_count; n := n + c;
  update ip_work w set poster = w.poster where w.key = any(a) and w.poster is distinct from m->>w.key;
  get diagnostics c = row_count; n := n + c;
  update now_titles w set poster = w.poster where w.key = any(a) and _poster_swap(w.poster, m->>w.key, 'x') is distinct from w.poster;
  update ott_top10 w set poster = w.poster where w.tkey = any(a) and _poster_swap(w.poster, m->>w.tkey, 'x') is distinct from w.poster;
  update film_type w set poster = w.poster where w.wkey = any(a) and _poster_swap(w.poster, m->>w.wkey, 'x') is distinct from w.poster;
  update tmdb_cache w set url = w.url where w.k in (select 'k:' || x from unnest(a) x) and _poster_swap(w.url, m->>substr(w.k, 3)) is distinct from w.url;
  return n;
end $$;
revoke all on function public._poster_apply(text[]) from public, anon, authenticated;

-- 포스터를 고를 작품: 아직 안 본 것(판, 방영과 공개 목록 먼저), 새 작품 목록은 14일, 나머지는 180일 뒤 다시. 애니메이션 제외
create or replace function public.poster_todo(lim int, tok text) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if tok is null or tok is distinct from (select v from ops_secret where k = 'face_tok') then raise exception 'no'; end if;
  return (with w as (
      select topic_tmdb_key(t.work) key, t.work->>'poster' cur, 0 o, 0 pop from topics t
      union all select n.key, n.poster, 1, coalesce(n.pop, 0) from now_titles n
      union all select o.tkey, o.poster, 1, 0 from ott_top10 o where o.tkey is not null
      union all select i.key, i.poster, 2, coalesce(i.pop, 0) from ip_work i
    ), u as (
      select w.key, min(o) o, max(pop) pop, (array_agg(cur order by o) filter (where coalesce(cur,'') <> ''))[1] cur
      from w where w.key ~ '^(tv|movie):[0-9]+$' group by 1
    )
    select coalesce(jsonb_agg(jsonb_build_object('key', key, 'lang', lang, 'cur', cur)), '[]'::jsonb) from (
      select u.key, i.lang, u.cur from u left join ip_work i on i.key = u.key left join poster_pick p on p.key = u.key
      where not (coalesce(i.genres, '{}') @> array['애니메이션'])
        and (u.cur is null or u.cur ~ '^/' or u.cur ~ '^https://image\.tmdb\.org/')
        and (p.key is null or (p.src = 'auto' and p.at < now() - case when u.o = 1 then interval '14 days' else interval '180 days' end))
      order by (p.key is not null), u.o, u.pop desc nulls last limit least(greatest(lim, 1), 1000)) z);
end $$;
revoke all on function public.poster_todo(int, text) from public;
grant execute on function public.poster_todo(int, text) to anon, authenticated, service_role;

-- 고른 결과 넣기. 사람이 고른 줄(manual)은 덮지 않고, 처음 포스터(cur)는 처음 값을 지킴
create or replace function public.poster_pick_put(rows jsonb, tok text) returns int
language plpgsql security definer set search_path to 'public' as $$
declare ks text[];
begin
  if tok is null or tok is distinct from (select v from ops_secret where k = 'face_tok') then raise exception 'no'; end if;
  -- 꺼져 있을 때 받으면 고른 값과 화면의 값이 어긋나므로 받지 않음
  if not coalesce((select (v->>'on')::boolean from app_config where k = 'poster_pick'), false) then raise exception 'poster_pick off'; end if;
  if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) > 500 then raise exception 'rows'; end if;
  insert into poster_pick(key, path, n, cur)
  select distinct on (r->>'key') r->>'key', r->>'path', least(coalesce((r->>'n')::int, 0), 99), r->>'cur' from jsonb_array_elements(rows) r
  where r->>'key' ~ '^(tv|movie):[0-9]+$' and r->>'err' is null
    and coalesce(r->>'path', '/a.jpg') ~ '^/[A-Za-z0-9_-]+\.(jpg|png)$' and coalesce(r->>'cur', '/a.jpg') ~ '^/[A-Za-z0-9_-]+\.(jpg|png)$'
  on conflict (key) do update set path = coalesce(excluded.path, poster_pick.path), n = excluded.n, at = now() where poster_pick.src = 'auto';
  select array_agg(distinct r->>'key') into ks from jsonb_array_elements(rows) r;
  return _poster_apply(ks);
end $$;
revoke all on function public.poster_pick_put(jsonb, text) from public;
grant execute on function public.poster_pick_put(jsonb, text) to anon, authenticated, service_role;

-- 배우 페이지 필모(people.profile.works)는 읽을 때 맞춤
create or replace function public._prof_posters(p jsonb) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select case when jsonb_typeof(p->'works') is distinct from 'array' then p else (
    with x as (select w, o, case w->>'type' when '영화' then 'movie:' else 'tv:' end || (w->>'id') key from jsonb_array_elements(p->'works') with ordinality e(w, o)),
         m as (select poster_paths(array(select key from x where key is not null)) j)
    select case when m.j = '{}'::jsonb then p else jsonb_set(p, '{works}', (
      select jsonb_agg(case when m.j ? x.key then x.w || jsonb_build_object('poster', _poster_swap(x.w->>'poster', m.j->>x.key, 'https://image.tmdb.org/t/p/w185')) else x.w end order by x.o) from x)) end from m) end $$;
revoke all on function public._prof_posters(jsonb) from public, anon, authenticated;

-- person_page는 다른 작업이 고친 지금 정의를 그대로 두고 필모 한 칸만 바꿈
do $$ declare d text := pg_get_functiondef('public.person_page(bigint)'::regprocedure);
begin
  if position('_prof_posters(p.profile)' in d) = 0 then
    if position('''profile'', p.profile,' in d) = 0 then raise exception 'person_page 모양이 바뀜'; end if;
    execute replace(d, '''profile'', p.profile,', '''profile'', _prof_posters(p.profile),');
  end if;
end $$;
