-- 288 (12/12 David 승인): 같은 이름 배우 중 TMDB 번호 없는 줄 합치기
-- 1) people_merge 고침: 두 줄 이름이 같으면 aliases가 null이 되어 not null 위반 -> coalesce(..., '{}')
do $d$ declare d text; begin
d := pg_get_functiondef('public.people_merge(bigint,bigint)'::regprocedure);
d := replace(d, 'update people set aliases = (select array_agg(distinct a) from unnest(coalesce(k.aliases, ''{}'') || d.name || coalesce(d.aliases, ''{}'')) a where a is not null and btrim(a) <> '''' and a <> k.name),',
  'update people set aliases = coalesce((select array_agg(distinct a) from unnest(coalesce(k.aliases, ''{}'') || d.name || coalesce(d.aliases, ''{}'')) a where a is not null and btrim(a) <> '''' and a <> k.name), ''{}''),');
execute d; end $d$;
-- 2) 합칠 목록(backup.merge_plan_20261212): 이름이 같고 TMDB 번호 있는 줄이 1개 이하인 묶음. 남길 줄은 TMDB 번호 있는 줄, 없으면 후보로 많이 쓰인 줄
--    TMDB 번호 있는 줄이 둘 이상인 동명이인(이수현, 주진모, 김재원, 윤상현)은 어느 사람인지 알 수 없어 그대로 둠
-- 3) select people_merge(keep, dup) from backup.merge_plan_20261212 (289줄, 12/12 실행). 백업: backup.people_/candidates_/cast_pool_/fan_follows_20261212_*
