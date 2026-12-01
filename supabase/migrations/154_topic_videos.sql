-- 154 작품 판의 유튜브 대표 영상(최근 30일 조회수가 가장 많은 관련 영상). 우리 화면 안 팝업에서 재생하려고 씀
create or replace function public.topic_videos(tid text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select jsonb_build_array(y.top) from topics t join yt_signal y
    on y.key = (case when t.work->>'kind' = '영화' then 'movie:' else 'tv:' end) || (t.work->>'tmdb_id')
    where t.id = tid and y.top ? 'id'), '[]'::jsonb)
$$;
grant execute on function public.topic_videos(text) to anon, authenticated;
