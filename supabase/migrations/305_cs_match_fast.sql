-- 305 (12/13 비용 점검): cron dc-cs-rematch(매시)가 한 번에 20초씩 DB를 씀. cs_match의 배우 찾기가 "이름 또는 별칭"을 OR로 묶어 매 보도마다 people 전체를 훑었음.
-- 이름 인덱스(people_cs_norm_name)로 먼저 찾고, 없을 때만 별칭을 훑게 바꿈. 서버의 지금 정의를 읽어 그 문장만 바꿈
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.cs_match'::regproc);
  d := replace(d,
    $a$select id into pid from people where cs_norm(name) = nm or nm = any(select cs_norm(x) from unnest(coalesce(aliases,'{}')) x) order by fans desc nulls last limit 1;$a$,
    $b$select id into pid from people where cs_norm(name) = nm order by fans desc nulls last limit 1;
  if pid is null then select id into pid from people where aliases is not null and cardinality(aliases) > 0 and nm = any(select cs_norm(x) from unnest(aliases) x) order by fans desc nulls last limit 1; end if;$b$);
  if position('cardinality(aliases) > 0' in d) = 0 then raise exception 'cs_match 정의가 예상과 달라 바꾸지 않음'; end if;
  execute d;
end $do$;
