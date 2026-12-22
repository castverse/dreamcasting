-- 384 되돌리기: 바꾼 포스터를 처음 포스터로 돌리고 함수와 트리거를 걷음. 표 poster_pick, poster_pick_old는 남겨 둠
-- 1) 먼저 끄기(트리거가 아무 일도 안 함). 이 줄만 따로 실행해 반영한 뒤 아래를 실행
update app_config set v = '{"on":false}' where k = 'poster_pick';
-- 2) 되돌리기. 줄마다 적어 둔 처음 값이 있으면 그 값, 뒤에 들어온 줄은 TMDB 기본 포스터(cur)
update topics t set work = jsonb_set(t.work, '{poster}', coalesce(to_jsonb(case when o.id is not null then o.old else _poster_swap(t.work->>'poster', p.cur) end), 'null'::jsonb))
  from poster_pick p, topics t2 left join poster_pick_old o on o.t = 'topics' and o.id = t2.id::text
  where t2.id = t.id and p.key = topic_tmdb_key(t2.work) and p.path is not null and t.work->>'poster' like '%' || p.path;
update ip_work w set poster = case when o.id is not null then o.old else _poster_swap(w.poster, p.cur) end
  from poster_pick p left join poster_pick_old o on o.t = 'ip_work' and o.id = p.key where p.key = w.key and p.path is not null and w.poster like '%' || p.path;
update now_titles w set poster = case when o.id is not null then o.old else _poster_swap(w.poster, p.cur) end
  from poster_pick p left join poster_pick_old o on o.t = 'now_titles' and o.id = p.key where p.key = w.key and p.path is not null and w.poster like '%' || p.path;
update ott_top10 w set poster = case when o.id is not null then o.old else _poster_swap(w.poster, p.cur) end
  from poster_pick p left join poster_pick_old o on o.t = 'ott_top10' and o.id = p.key where p.key = w.tkey and p.path is not null and w.poster like '%' || p.path;
update film_type w set poster = case when o.id is not null then o.old else _poster_swap(w.poster, p.cur) end
  from poster_pick p left join poster_pick_old o on o.t = 'film_type' and o.id = p.key where p.key = w.wkey and p.path is not null and w.poster like '%' || p.path;
update tmdb_cache w set url = case when o.id is not null then o.old else _poster_swap(w.url, p.cur) end
  from poster_pick p left join poster_pick_old o on o.t = 'tmdb_cache' and o.id = p.key where w.k = 'k:' || p.key and p.path is not null and w.url like '%' || p.path;
-- 3) 함수와 트리거 걷기
set lock_timeout = '3s';
do $$ declare d text := pg_get_functiondef('public.person_page(bigint)'::regprocedure);
begin execute replace(d, '_prof_posters(p.profile)', 'p.profile'); end $$;
drop trigger if exists poster_pick_t on topics;
drop trigger if exists poster_pick_t on ip_work;
drop trigger if exists poster_pick_t on now_titles;
drop trigger if exists poster_pick_t on ott_top10;
drop trigger if exists poster_pick_t on film_type;
drop trigger if exists poster_pick_t on tmdb_cache;
drop function if exists public._poster_trg();
drop function if exists public._prof_posters(jsonb);
drop function if exists public.poster_todo(int, text);
drop function if exists public.poster_pick_put(jsonb, text);
drop function if exists public._poster_apply(text[]);
-- poster_paths와 _poster_swap은 남겨 둠(Edge Function이 부르며, 스위치가 꺼져 있으면 빈 값)
