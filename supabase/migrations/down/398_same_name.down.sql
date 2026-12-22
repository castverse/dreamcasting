-- 이름을 원래대로 되돌림. 새로 이은 배우(이유리, 김지수, 김남주)는 지우지 않고 merged_into나 숨김은 따로 정할 것
set lock_timeout = '5s';
delete from tmdb_cache c using name_tags t where c.k in ('p:' || t.base || ' (' || t.label || ')', 'pid:' || t.base || ' (' || t.label || ')', 'p:' || t.base, 'pid:' || t.base);
update candidates c set name = t.base from name_tags t where c.person_id = t.person_id and c.name = t.base || ' (' || t.label || ')';
update cast_pool c set name = t.base from name_tags t where c.person_id = t.person_id and c.name = t.base || ' (' || t.label || ')';
update ip_cast c set name = t.base from name_tags t join people p on p.id = t.person_id where c.tmdb_person = p.tmdb_id and c.name = t.base || ' (' || t.label || ')';
update roles r set orig = t.base from name_tags t where r.orig_pid = t.person_id and r.orig = t.base || ' (' || t.label || ')';
update actor_meta m set name = t.base from name_tags t where m.name = t.base || ' (' || t.label || ')' and not exists (select 1 from actor_meta x where x.name = t.base);
-- 배우 김남주(1987)와 가수 김남주(2361)를 나눈 것은 서로 다른 사람이라 되돌리지 않음
update people p set name = t.base, aliases = array_remove(p.aliases, t.base) from name_tags t where p.id = t.person_id and p.name = t.base || ' (' || t.label || ')';
drop function if exists public.people_tag(bigint, text);
drop function if exists public.people_photo_pin(bigint, text);
drop table if exists public.name_tags;
