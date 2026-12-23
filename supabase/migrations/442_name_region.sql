-- 441에 이어: 홍콩 영화배우 여소룡(Bruce Le)이 나라가 비어 한국 배우로 묶여 있던 것. 나라가 비었는데 도감 ㄱ~ㅎ에 있는 사람은 orig가 한글로 돌려주므로 예전 로마자 기록을 비움
update people set region = 'hk' where tmdb_id = 270182 and region is null and merged_into is null;
delete from tmdb_cache t using people p join arc_ppl_x x on x.person_id = p.id where t.k = 'orig:' || p.name and p.region is null and p.merged_into is null and x.ini ~ '[ㄱ-ㅎ]' and t.updated_at < '2090-01-01';
select arc_meta_refresh();
