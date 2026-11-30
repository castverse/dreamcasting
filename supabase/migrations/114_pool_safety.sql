-- 114 후보 풀 안전장치 (2026-11-29 보수 정책)
-- 작고한 배우와 부정적 이슈로 막은 인물은 후보 풀에서 빼고, 셀럽 와일드카드는 recommend에서 중단
alter table public.cast_pool add column if not exists died date;
alter table public.cast_pool add column if not exists blocked boolean not null default false;
alter table public.cast_pool add column if not exists died_at timestamptz;
alter table public.people add column if not exists died date;
create index if not exists cast_pool_tmdb on public.cast_pool(tmdb_id);

-- deathsync(Wikidata P570)가 cast_pool.died를 채운 뒤 people.died로 옮김
create or replace function public.pool_died_sync()
 returns integer
 language sql
 security definer
 set search_path to 'public'
as $function$
  with u as (update people p set died = c.died from cast_pool c where c.died is not null and p.died is distinct from c.died and (c.person_id = p.id or (c.tmdb_id is not null and c.tmdb_id = p.tmdb_id)) returning 1)
  select count(*)::int from u $function$;
revoke all on function public.pool_died_sync() from public, anon, authenticated;
