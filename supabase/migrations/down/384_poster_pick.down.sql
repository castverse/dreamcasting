-- 384 되돌리기: 바꾼 포스터를 처음 포스터(poster_pick.cur)로 돌리고 함수와 트리거를 걷음. 표 poster_pick은 남겨 둠
do $$ declare d text := pg_get_functiondef('public.person_page(bigint)'::regprocedure);
begin execute replace(d, '_prof_posters(p.profile)', 'p.profile'); end $$;
drop trigger if exists poster_pick_t on topics;
drop trigger if exists poster_pick_t on ip_work;
drop trigger if exists poster_pick_t on now_titles;
drop trigger if exists poster_pick_t on ott_top10;
drop trigger if exists poster_pick_t on film_type;
drop trigger if exists poster_pick_t on tmdb_cache;
update topics t set work = jsonb_set(t.work, '{poster}', to_jsonb(_poster_swap(t.work->>'poster', p.cur))) from poster_pick p
  where p.key = topic_tmdb_key(t.work) and p.path is not null and p.cur is not null and t.work->>'poster' like '%' || p.path;
update ip_work w set poster = p.cur from poster_pick p where p.key = w.key and p.path is not null and p.cur is not null and w.poster = p.path;
update now_titles w set poster = _poster_swap(w.poster, p.cur) from poster_pick p where p.key = w.key and p.path is not null and p.cur is not null and w.poster like '%' || p.path;
update ott_top10 w set poster = _poster_swap(w.poster, p.cur) from poster_pick p where p.key = w.tkey and p.path is not null and p.cur is not null and w.poster like '%' || p.path;
update film_type w set poster = _poster_swap(w.poster, p.cur) from poster_pick p where p.key = w.wkey and p.path is not null and p.cur is not null and w.poster like '%' || p.path;
update tmdb_cache w set url = _poster_swap(w.url, p.cur) from poster_pick p where w.k = 'k:' || p.key and p.path is not null and p.cur is not null and w.url like '%' || p.path;
update app_config set v = '{"on":false}' where k = 'poster_pick';
drop function if exists public._poster_trg();
drop function if exists public._prof_posters(jsonb);
drop function if exists public.poster_todo(int, text);
drop function if exists public.poster_pick_put(jsonb, text);
drop function if exists public._poster_apply(text[]);
-- poster_paths는 남겨 둠(Edge Function이 부르며, 스위치가 꺼져 있으면 빈 값). _poster_swap도 남겨 둠
