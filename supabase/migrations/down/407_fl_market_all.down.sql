-- 407 되돌리기: 상한 200, 권역은 추천 풀 값만
do $mig$
declare s text := pg_get_functiondef('public.fl_market'::regproc);
  a text := $a$limit least(greatest(lim, 1), 500))$a$; b text := $a$limit least(greatest(lim, 1), 200))$a$; c text := $a$'reg', coalesce((select cp.region from cast_pool cp where cp.person_id = top.id and cp.region is not null limit 1), (select p.region from people p where p.id = top.id)))$a$; d text := $a$'reg', (select cp.region from cast_pool cp where cp.person_id = top.id and cp.region is not null limit 1))$a$;
begin
  if strpos(s, a) = 0 or strpos(s, c) = 0 then raise exception 'fl_market 정의가 예상과 다름'; end if;
  execute replace(replace(s, a, b), c, d);
end $mig$;
