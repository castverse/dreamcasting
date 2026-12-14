-- 314: DNA 성향 지도의 전체 분포(평균과 0.2 간격 칸별 건수). 개인 식별 없이 위치 칸만, 테스트와 QA 제외, 최근 180일
create or replace function public.dna_dist()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with r as (
    select d.orig, d.star from dna_result d
    left join profiles p on p.id = d.user_id
    where d.created_at > now() - interval '180 days' and d.orig is not null and d.star is not null
      and d.sid not like 'qa\_%' and coalesce(p.test_tag, '') not in ('qa')
  ), b as (
    select round(greatest(-1, least(1, orig)) * 5) / 5 as x, round(greatest(-1, least(1, star)) * 5) / 5 as y, count(*) c from r group by 1, 2
  )
  select jsonb_build_object('n', (select count(*) from r), 'ax', (select avg(orig) from r), 'ay', (select avg(star) from r),
    'sx', (select coalesce(stddev_samp(orig), 0) from r), 'sy', (select coalesce(stddev_samp(star), 0) from r),
    'bins', coalesce((select jsonb_agg(jsonb_build_array(x, y, c)) from b), '[]'::jsonb))
$$;
grant execute on function public.dna_dist() to anon, authenticated;
