-- region을 예전 값으로. 후보 풀 region은 backup.cast_pool_20261222_230821에서, resolve_person과 arc_ppl_put은 앞 번호 파일의 정의로 되돌림
drop trigger if exists a_pool_region_kr on public.cast_pool;
drop function if exists public._pool_region_kr();
update cast_pool c set region = b.region, regions = b.regions from backup.cast_pool_20261222_230821 b where b.id = c.id and c.region is distinct from b.region;
update people p set region = f.old_region from people_region_fix f where f.person_id = p.id and p.region is not distinct from f.new_region;
drop table if exists public.people_region_fix;
drop trigger if exists zz_name_tag on public.cast_pool;
drop trigger if exists zz_name_tag on public.candidates;
drop trigger if exists zz_name_tag on public.ip_cast;
drop function if exists public._name_tag_keep();
