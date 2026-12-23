-- 467 되돌리기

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
update died_check set status='ok' where status='set';
alter table died_check drop constraint if exists died_check_status_check;
alter table died_check add constraint died_check_status_check check (status in ('wait','ok','no'));
