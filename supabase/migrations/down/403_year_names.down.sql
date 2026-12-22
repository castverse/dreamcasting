-- 이름은 backup.people_20261222_230821의 값으로, 합친 두 사람은 merged_into를 비워 되돌림
update people p set name = b.name, aliases = b.aliases, merged_into = b.merged_into, qid = b.qid from backup.people_20261222_230821 b where b.id = p.id and p.id in (2701, 2757, 2973, 2387, 2594, 2852, 2964, 3006, 2371, 2557, 466, 554);
