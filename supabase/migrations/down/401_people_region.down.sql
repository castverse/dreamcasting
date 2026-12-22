-- region을 예전 값으로. 후보 풀 region은 backup.cast_pool_20261222_230821에서, resolve_person과 arc_ppl_put은 새 정의를 그대로 둬도 동작함(397 되돌리기도 _ko_surname_ok을 남김)
drop trigger if exists a_pool_region_kr on public.cast_pool;
drop function if exists public._pool_region_kr();
update cast_pool c set region = b.region, regions = b.regions from backup.cast_pool_20261222_230821 b where b.id = c.id and c.region is distinct from b.region;
update people p set region = f.old_region from people_region_fix f where f.person_id = p.id and p.region is not distinct from f.new_region;
drop table if exists public.people_region_fix;
drop trigger if exists zz_name_tag on public.cast_pool;
drop trigger if exists zz_name_tag on public.candidates;
drop trigger if exists zz_name_tag on public.ip_cast;
drop function if exists public._name_tag_keep();
-- 닫힌 판에서 숨긴 외국 배우 후보를 다시 보이게
update candidates c set in_set = b.in_set from backup.candidates_20261222_230424 b, people p where b.id = c.id and p.id = b.person_id and p.name in ('임달화', '증국상') and b.in_set and not c.in_set;
