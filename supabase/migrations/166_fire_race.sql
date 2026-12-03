-- 광장 랭킹 카드 "일주일 순위 레이스"(12/3 시안 B): 최근 날의 화력 상위 n명이 지난 days일 동안 몇 위였는지
create or replace function public.fire_race(days int default 7, n int default 5)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with d as (select max(day) mx from fire_daily),
  t as (select person_id, rank from fire_daily, d where day=d.mx order by rank limit least(greatest(coalesce(n,5),3),8)),
  s as (select generate_series(d.mx-(least(greatest(coalesce(days,7),3),14)-1), d.mx, interval '1 day')::date dy from d)
  select jsonb_build_object(
    'days', (select jsonb_agg(to_char(dy,'MM-DD') order by dy) from s),
    'rows', (select jsonb_agg(jsonb_build_object('pid',t.person_id,'name',p.name,
       'img',(select url from tmdb_cache c where c.k='p:'||p.name and c.url like 'https://image.tmdb.org/%' limit 1),
       'ranks',(select jsonb_agg(f.rank order by s.dy) from s left join fire_daily f on f.day=s.dy and f.person_id=t.person_id),
       'score',(select score from fire_daily f, d where f.day=d.mx and f.person_id=t.person_id)) order by t.rank)
     from t join people p on p.id=t.person_id))
$$;
grant execute on function public.fire_race(int,int) to anon, authenticated;
