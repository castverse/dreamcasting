-- 매시간 도는 캐스팅 기사 연결(cs_rematch)이 느려진 것 고침. 연결 규칙은 그대로, 찾는 길만 인덱스로 바꿈.
-- 느린 곳 둘: 판의 원작 제목(work->>'title')에 인덱스가 없어 기사마다 판 전체를 읽음, 배우 별칭을 기사마다 전부 정규화함.
create or replace function public.cs_norm_arr(a text[]) returns text[]
 language sql immutable parallel safe
as $function$ select array(select public.cs_norm(x) from unnest(a) x) $function$;

create index if not exists topics_cs_norm_work_title on public.topics (public.cs_norm(work->>'title'));
create index if not exists people_cs_norm_aliases on public.people using gin (public.cs_norm_arr(aliases));

-- 서버에 있는 cs_match에서 별칭 찾기 조건 한 곳만 바꿈
do $do$
declare d text; o text := 'aliases is not null and cardinality(aliases) > 0 and nm = any(select cs_norm(x) from unnest(aliases) x)';
begin
  d := pg_get_functiondef('public.cs_match(bigint)'::regprocedure);
  if position(o in d) = 0 then raise exception 'cs_match가 예상과 다름'; end if;
  execute replace(d, o, 'public.cs_norm_arr(aliases) @> array[nm]');
end $do$;

analyze public.topics;
analyze public.people;
