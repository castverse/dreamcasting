-- 로마자로 남은 배역명과 제목을 한글로(12/23 David). 근거는 영화진흥위원회 배역명, 한국어 위키백과, Wikidata만
-- 찾은 것은 ch_src, title_src에 근거와 함께 남기고, 화면이 읽는 tmdb_cache(chko:)와 ip_work.title로 옮김(배역명은 koname_apply, 제목은 확인한 뒤 prev, val, applied_at을 남기며 직접)
create table if not exists ch_src (key text not null, ch text not null, name text, val text not null, src text not null, whole boolean, at timestamptz default now(), prev jsonb, applied_at timestamptz, primary key (key, ch));
create table if not exists koname_seen (key text primary key, wiki text, n int, total int, at timestamptz default now());
create table if not exists title_src (key text primary key, wiki text, label text, prev text, val text, at timestamptz default now(), applied_at timestamptz);
alter table ch_src enable row level security; alter table koname_seen enable row level security; alter table title_src enable row level security;
revoke all on ch_src, koname_seen, title_src from anon, authenticated;
grant all on ch_src, koname_seen, title_src to service_role;

-- 여러 번 동시에 불러도 겹치지 않게 뽑은 작품을 koname_seen에 먼저 적음(실패하면 n이 비어 있음: 그 줄을 지우고 다시)
create or replace function koname_todo(lim int default 20) returns jsonb language plpgsql volatile security definer set search_path to 'public' as $$
declare r jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('koname_todo'));
  create temp table _kt on commit drop as select key, title, year, split_part(key, ':', 1) m from ip_work w where lang = 'ko'
      and not exists (select 1 from koname_seen s where s.key = w.key)
      and exists (select 1 from ip_cast c where c.key = w.key and c.character ~ '[A-Za-z]' and c.character !~ '[가-힣]')
      order by pop desc nulls last, key limit lim;
  insert into koname_seen(key) select key from _kt on conflict do nothing;
  with k as (select w.key, kc.name, min(kc.role) role from _kt w join kobis_movie km on w.m = 'movie' and regexp_replace(km.nm, '[^가-힣A-Za-z0-9]', '', 'g') = regexp_replace(w.title, '[^가-힣A-Za-z0-9]', '', 'g') and abs(coalesce(km.prdt_year::int, w.year) - w.year) <= 1
      join kobis_cast kc on kc.movie_cd = km.movie_cd and kc.role ~ '[가-힣]' group by 1, 2 having count(distinct kc.role) = 1)
  select coalesce(jsonb_agg(jsonb_build_object('key', w.key, 'title', w.title, 'cast', (select coalesce(jsonb_agg(jsonb_build_object('ch', c.character, 'name', c.name, 'kob', k.role) order by c.ord), '[]')
      from ip_cast c left join k on k.key = c.key and k.name = c.name where c.key = w.key and c.character ~ '[A-Za-z]' and c.character !~ '[가-힣]' and c.character !~* 'self|narrator|voice'))), '[]') into r from _kt w;
  return r;
end $$;

create or replace function title_src_todo(lim int default 200) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(key), '[]') from (select key from ip_work w where title !~ '[가-힣]' and not exists (select 1 from title_src s where s.key = w.key) order by pop desc nulls last limit lim) x $$;

-- 화면이 읽는 캐시 열쇠 두 가지: 배우 페이지(meta)는 배역명 60자까지, 작품 페이지(wdetail)는 괄호 앞 30자까지
create or replace function _ch_keys(p_key text, p_ch text) returns text[] language sql immutable set search_path to 'public' as $$
  select array_agg(distinct 'chko:' || case split_part(p_key, ':', 1) when 'tv' then '드라마' else '영화' end || ':' || split_part(p_key, ':', 2) || ':' || x) from unnest(array[left(p_ch, 60), left(regexp_replace(p_ch, '\s*\(.*$', ''), 30)]) x where x <> '' $$;

-- 비어 있거나 없는 이름을 채우고, AI가 적어 둔 이름이 근거(영화진흥위원회, 위키백과 출연진 줄)와 다르면 근거 쪽으로 바꿈. 앞 값은 prev에
create or replace function koname_apply() returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  create temp table _ka on commit drop as
    select distinct on (u.kk) u.kk k, c.val, c.key, c.ch, t.url old from ch_src c cross join lateral unnest(_ch_keys(c.key, c.ch)) u(kk) left join tmdb_cache t on t.k = u.kk
    where c.applied_at is null and (coalesce(t.url, '') = '' or (c.src in ('kobis', 'wiki') and c.whole and replace(t.url, ' ', '') <> replace(c.val, ' ', '')
      and position(replace(c.val, ' ', '') in replace(t.url, ' ', '')) = 0)) order by u.kk, c.whole desc, c.ch;
  create index on _ka(key, ch); analyze _ka;
  insert into tmdb_cache(k, url, updated_at) select k, val, now() from _ka on conflict (k) do update set url = excluded.url, updated_at = now();
  get diagnostics n = row_count;
  update ch_src c set applied_at = now(), prev = (select jsonb_object_agg(a.k, coalesce(a.old, '')) from _ka a where a.key = c.key and a.ch = c.ch) where applied_at is null;
  return n;
end $$;

-- 이미 만들어 둔 배우 프로필의 한국 작품 배역명도 같은 캐시로 바꿈
create or replace function koname_profiles() returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  with p as (select p.id, jsonb_agg(case when t.url ~ '[가-힣]' then w || jsonb_build_object('che', w->>'ch', 'ch', t.url) else w end order by o) works, bool_or(t.url ~ '[가-힣]') hit
      from people p, jsonb_array_elements(case when jsonb_typeof(p.profile->'works') = 'array' then p.profile->'works' else '[]' end) with ordinality e(w, o)
      left join tmdb_cache t on w->>'ol' = 'ko' and w->>'ch' !~ '[가-힣]' and w->>'ch' ~ '[A-Za-z]' and t.k = 'chko:' || (w->>'type') || ':' || (w->>'id') || ':' || left(w->>'ch', 60)
      group by p.id)
  update people x set profile = jsonb_set(x.profile, '{works}', p.works) from p where p.id = x.id and p.hit;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function koname_todo(int), title_src_todo(int), koname_apply(), koname_profiles(), _ch_keys(text, text) from public, anon, authenticated;
grant execute on function koname_todo(int), title_src_todo(int), koname_apply(), koname_profiles(), _ch_keys(text, text) to service_role;
