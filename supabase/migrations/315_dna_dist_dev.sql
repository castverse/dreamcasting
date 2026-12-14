-- 315: 개발 중에는 QA, 테스트 분석도 전체 분포에 넣음(12/13 David). 출시 직전 purge_test_data와 QA DNA 기록 삭제 뒤 dna_dist는 그때 남은 실제 기록으로 바로 다시 계산됨(저장된 집계 없음)
create or replace function public.dna_dist()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with r as (
    select d.orig, d.star from dna_result d
    where d.created_at > now() - interval '180 days' and d.orig is not null and d.star is not null
  ), b as (
    select round(greatest(-1, least(1, orig)) * 5) / 5 as x, round(greatest(-1, least(1, star)) * 5) / 5 as y, count(*) c from r group by 1, 2
  )
  select jsonb_build_object('n', (select count(*) from r), 'ax', (select avg(orig) from r), 'ay', (select avg(star) from r),
    'sx', (select coalesce(stddev_samp(orig), 0) from r), 'sy', (select coalesce(stddev_samp(star), 0) from r),
    'bins', coalesce((select jsonb_agg(jsonb_build_array(x, y, c)) from b), '[]'::jsonb))
$$;
