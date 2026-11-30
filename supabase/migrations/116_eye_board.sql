-- 116 안목 = 촉 적중률. 포인트(화폐), 명성(등급)과 따로 매김. 적은 표본이 1위를 차지하지 않게 (적중+1)/(정산+2)로 보정
create or replace function public.eye_board(lim int default 20)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with s as (
    select b.user_id, count(*) filter (where b.result='win') hits, count(*) filter (where b.result in ('win','lose')) n
    from pm_bet b group by b.user_id
  ), r as (
    select s.*, p.nickname, round((s.hits + 1)::numeric / (s.n + 2) * 100, 1) score,
      rank() over (order by (s.hits + 1)::numeric / (s.n + 2) desc, s.n desc) rk
    from s join profiles p on p.id = s.user_id where s.n > 0
  )
  select jsonb_build_object(
    'board', coalesce((select jsonb_agg(jsonb_build_object('nickname', nickname, 'hits', hits, 'n', n, 'rate', round(hits::numeric / n * 100), 'score', score, 'rank', rk) order by rk, n desc)
       from (select * from r order by rk limit greatest(1, least(lim, 100))) x), '[]'),
    'me', (select jsonb_build_object('hits', coalesce(s.hits,0), 'n', coalesce(s.n,0), 'rate', case when s.n > 0 then round(s.hits::numeric / s.n * 100) end, 'rank', (select rk from r where r.user_id = auth.uid()), 'of', (select count(*) from r))
           from (select 1) one left join s on s.user_id = auth.uid() where auth.uid() is not null))
$$;
grant execute on function public.eye_board(int) to anon, authenticated;
