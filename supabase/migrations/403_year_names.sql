-- 이름 뒤에 생년이 붙어 있던 10명(생년은 화면에 내지 않는 규칙). 같은 사람은 합치고, 비어 있는 이름은 그대로, 나머지는 하는 일을 덧말로
select people_merge(466, 2371);
select people_merge(554, 2557);
with v(id, l) as (values (2701, null), (2757, null), (2973, null), (2387, '가수'), (2594, '가수'), (2852, '가수'), (2964, '가수'), (3006, '방송인')),
n as (select p.id, p.name old, regexp_replace(p.name, ' \([0-9]{4}년\)$', '') || coalesce(' (' || v.l || ')', '') nw from v join people p on p.id = v.id where p.name ~ '\([0-9]{4}년\)$'),
u as (update people p set name = n.nw, updated_at = now() from n where p.id = n.id and not exists (select 1 from people q where q.name = n.nw and q.merged_into is null) returning p.id),
c as (update candidates c set name = n.nw from n where c.person_id = n.id and c.name = n.old returning 1)
update cast_pool c set name = n.nw from n where c.person_id = n.id and c.name = n.old;
-- 닫힌 한국판에 남아 있던 외국 배우 후보(표 없음)를 숨김
update candidates c set in_set = false from roles r, topics t, people p where r.id = c.role_id and t.id = r.topic_id and p.id = c.person_id and t.cat = 'us2k' and p.region in ('cn', 'hk', 'tw', 'jp', 'intl') and c.in_set and not (t.closed_at is null and t.closes_at > now()) and not exists (select 1 from votes v where v.candidate_id = c.id);
-- 별칭에 남은 생년 표기도 지움
update people set aliases = array(select a from unnest(aliases) a where a !~ '\([0-9]{4}년') where merged_into is null and exists (select 1 from unnest(aliases) a where a ~ '\([0-9]{4}년');
