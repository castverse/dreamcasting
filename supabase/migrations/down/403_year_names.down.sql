-- 이름은 backup.people_20261222_230821의 값으로, 합친 두 사람은 merged_into를 비워 되돌림
update people p set name = b.name, aliases = b.aliases, merged_into = b.merged_into, qid = b.qid from backup.people_20261222_230821 b where b.id = p.id and p.id in (2701, 2757, 2973, 2387, 2594, 2852, 2964, 3006, 2371, 2557, 466, 554);
-- 후보와 후보 풀의 이름, 사람 번호, 보임 여부. 그 밖에 people_merge가 옮긴 팬, 최애 연결은 되돌리지 않음(합치기 전 두 줄에는 없었음을 확인하고 쓸 것)
update candidates c set name = b.name, person_id = b.person_id, in_set = b.in_set from backup.candidates_20261222_230424 b left join people p on p.id = b.person_id
where b.id = c.id and (b.person_id in (2701, 2757, 2973, 2387, 2594, 2852, 2964, 3006, 2371, 2557) or (p.name in ('성룡', '양가휘') and b.in_set and not c.in_set));
update cast_pool c set name = b.name, person_id = b.person_id from backup.cast_pool_20261222_230821 b where b.id = c.id and b.person_id in (2701, 2757, 2973, 2387, 2594, 2852, 2964, 3006, 2371, 2557);
