-- 별세일은 두 출처가 같을 때만 배우 페이지에 (12/23 David: 고인 예우 기준)
-- 살아 있는 배우 한 명이 위키데이터 한 곳의 잘못된 값으로 별세로 적혀 있던 문제
-- 추천 풀에서 빼는 일(cast_pool.died)은 예전처럼 한 출처로도 하고, 별세 표기(people.died)는 deathsync가 TMDB와 대조한 뒤에만 적음
-- died_check.status: ok 두 출처 같음, wait 확인 대기, set 사람이 확인해 정한 날짜, no 별세가 아님(다시 적지 않음)
alter table public.died_check drop constraint if exists died_check_status_check;
alter table public.died_check add constraint died_check_status_check check (status in ('wait','ok','set','no'));

create or replace function public.pool_died_sync() returns integer
language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  -- 별세가 아니라고 확인한 사람은 추천 풀에서도 되돌림
  update cast_pool c set died = null from people p join died_check d on d.person_id = p.id and d.status = 'no'
   where c.died is not null and (c.person_id = p.id or c.tmdb_id = p.tmdb_id);
  -- TMDB 번호가 없어 대조할 수 없는 사람은 확인 대기로만
  insert into died_check(person_id, wd, tmdb, status)
    select distinct on (p.id) p.id, c.died, null::date, 'wait' from cast_pool c join people p on p.id = c.person_id
     where c.died is not null and p.died is null and p.tmdb_id is null and p.merged_into is null order by p.id
  on conflict (person_id) do nothing;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.pool_died_sync() from public, anon, authenticated;
grant execute on function public.pool_died_sync() to service_role;
