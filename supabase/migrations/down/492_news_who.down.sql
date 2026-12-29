-- 492 되돌리기: 새 소식의 확인 대기를 끄고 처음 뽑힌 이름을 되살림(칸과 표는 남김)
alter table news_item disable trigger news_item_who;
update news_item set names = array(select jsonb_array_elements_text(names_ck->'raw')) where names_ck is not null and coalesce(names_ck->>'lock', '') <> 'true';
do $m$ declare d text := pg_get_functiondef('public._job_fill(integer)'::regprocedure);
begin execute regexp_replace(d, E'  perform _job_try\\(''newswho''[^\n]*\n', ''); end $m$;
