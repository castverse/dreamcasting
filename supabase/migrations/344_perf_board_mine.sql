-- 12/16 David: 배우 페이지 알아보기 필모에 팬 평균 연기 점수와 "내 점수"를 붙이고, 팬 라운지에 연기 한줄평을 모아 보여 주려고
-- perf_board에 내 점수(my), 내 한줄평(my_review)과 한줄평 시각(at)을 더함. 나머지는 서버에 있던 정의 그대로
create or replace function public.perf_board(pid bigint)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'media', p.media, 'tmdb_id', p.tmdb_id, 'title', p.title, 'year', p.year, 'ch', p.ch,
    'n', (select count(*) from perf_scores s where s.perf_id = p.id), 'avg', (select round(avg(score),1) from perf_scores s where s.perf_id = p.id),
    'my', (select s.score from perf_scores s where s.perf_id = p.id and s.user_id = auth.uid()),
    'my_review', (select s.review from perf_scores s where s.perf_id = p.id and s.user_id = auth.uid()),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('nick', pr.nickname, 'score', s.score, 'review', s.review, 'at', s.updated_at) order by s.updated_at desc) from (select * from perf_scores s where s.perf_id = p.id and s.review is not null order by updated_at desc limit 5) s join profiles pr on pr.id = s.user_id), '[]'))
    order by p.year desc nulls last), '[]')
  from performances p where p.person_id = pid and not p.hidden $function$;
