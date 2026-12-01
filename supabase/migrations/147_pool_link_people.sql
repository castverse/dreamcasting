-- 147 후보 풀에 새로 들어온 해외 배우를 people에 만들고 연결(12/1 해외 배우 보강)
insert into people(tmdb_id, name, name_en, gender, pop, region, acted, kinds, birth, srcs)
select c.tmdb_id, c.name, c.name_en, c.gender, c.pop, c.region, true, array['actor'], c.birth, array['tmdb']
from cast_pool c where c.person_id is null and c.tmdb_id is not null and not coalesce(c.blocked, false)
on conflict (tmdb_id) do nothing;
update cast_pool c set person_id = p.id from people p where c.person_id is null and p.tmdb_id = c.tmdb_id;
