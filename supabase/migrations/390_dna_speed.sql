-- 390 첫 리포트 결정 속도 분포(12/22 David 승인, 시안 19). 읽기만. 개인 값은 없고 칸별 건수만 돌려줌(등급 T2)
-- 사람마다 마지막 분석 하나, 후보가 한눈에 다 보이는 카드로 고른 기록("all": 1)만. 칸은 1초부터 2^0.3배씩 17칸(live_rep5.js와 같은 셈)
create or replace function public.dna_speed() returns jsonb language sql stable security definer set search_path to 'public' as $$
  with s as (
    select distinct on (sid) (bh->'xp'->>'med')::numeric / 1000 sec from dna_result
    where created_at > now() - interval '180 days' and sid not like 'qa\_%' and test_tag is null
      and jsonb_typeof(bh->'xp'->'med') = 'number' and (bh->'xp'->>'med')::numeric > 0 and bh::text like '%"all": 1%'
    order by sid, created_at desc),
  k as (select least(16, floor(log(2, greatest(sec, 1)) / 0.3))::int b, count(*) c from s group by 1)
  select jsonb_build_object('n', (select coalesce(sum(c), 0) from k), 'b', (select jsonb_agg(coalesce(k.c, 0) order by g) from generate_series(0, 16) g left join k on k.b = g))
$$;
revoke all on function public.dna_speed() from public;
grant execute on function public.dna_speed() to anon, authenticated, service_role;
