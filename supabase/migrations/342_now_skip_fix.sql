-- 12/16: 첫 방영 2년 넘은 작품 빼기는 새 시즌(시그널, 굿파트너 등)까지 빼서 없앰. 단막극, 묶음 프로그램 제목만 뺌
create or replace function public.now_title_skip(t text, st text, d date) returns boolean language sql immutable as $$
  select coalesce(t,'') ~ '(스페셜|단막|드라마 ?스테이지|드라마 ?페스타|베스트 ?극장|드라마 ?시티)'
$$;
-- 넷플릭스 판 초안 후보에서 예능, 리얼리티, 토크, 다큐, 애니 빼기
create or replace function public.ott_draft_todo() returns text[] language sql stable security definer set search_path = public as $$
  with wk as (select max(week) w from ott_top10 where platform = 'netflix' and country = 'KR')
  select coalesce(array_agg(distinct w.title), '{}') from ott_top10 o join wk on o.week = wk.w join ip_work w on w.key = o.tkey
  where o.platform = 'netflix' and o.country = 'KR' and o.tkey is not null and coalesce(w.year, 9999) <= extract(year from current_date)::int - 2
    and not exists (select 1 from unnest(coalesce(w.genres, '{}'::text[])) g where g ~* '(리얼리티|토크|뉴스|다큐|애니|reality|talk|news|documentary|animation)')
    and not exists (select 1 from topics t where (t.work->>'tmdb_id') = split_part(o.tkey, ':', 2) or topic_tmdb_key(t.work) = o.tkey or t.auto->>'key' = o.tkey)
$$;
revoke all on function public.ott_draft_todo() from public, anon, authenticated;
-- cron dc-ott10-draft(매주 수 03:17 UTC) select ott_draft_kick()
