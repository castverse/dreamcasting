-- 458 되돌리기: 채운 배역명은 지우고(다음에 열 때 다시 찾음), 제목은 title_src.prev로
update tmdb_cache t set url = x.v from (select e.key k, e.value v from ch_src, jsonb_each_text(prev) e where prev is not null) x where x.k = t.k and x.v <> '';
delete from tmdb_cache t using (select e.key k from ch_src, jsonb_each_text(prev) e where prev is not null and e.value = '') x where x.k = t.k;
update ip_work w set title = s.prev from title_src s where s.key = w.key and s.applied_at is not null and s.prev is not null;
drop function if exists koname_apply(); drop function if exists koname_profiles(); drop function if exists koname_todo(int); drop function if exists title_src_todo(int); drop function if exists _ch_keys(text, text);
drop table if exists ch_src; drop table if exists koname_seen; drop table if exists title_src;
