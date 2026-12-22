-- 407 영입 시장: 권역마다 영입할 수 있는 배우가 모두 나오게 (2026-12-22)
-- 전에는 점수 높은 200명까지만 돌려줘 중국 55명 중 2명, 일본 9명 중 1명만 나왔음. 상한을 500으로(전체 약 420명).
-- 추천 풀에 권역이 비어 있는 배우는 people.region을 씀. 서버의 지금 정의에서 두 곳만 바꿈(점수, 비용, 권한은 그대로).
do $mig$
declare s text := pg_get_functiondef('public.fl_market'::regproc);
  a text := $a$limit least(greatest(lim, 1), 200))$a$; b text := $a$limit least(greatest(lim, 1), 500))$a$; c text := $a$'reg', (select cp.region from cast_pool cp where cp.person_id = top.id and cp.region is not null limit 1))$a$; d text := $a$'reg', coalesce((select cp.region from cast_pool cp where cp.person_id = top.id and cp.region is not null limit 1), (select p.region from people p where p.id = top.id)))$a$;
begin
  if strpos(s, a) = 0 or strpos(s, c) = 0 then raise exception 'fl_market 정의가 예상과 다름'; end if;
  execute replace(replace(s, a, b), c, d);
end $mig$;
