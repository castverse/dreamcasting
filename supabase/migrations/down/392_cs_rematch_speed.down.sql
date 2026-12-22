do $do$
declare d text; n text := 'public.cs_norm_arr(aliases) @> array[nm]';
begin
  d := pg_get_functiondef('public.cs_match(bigint)'::regprocedure);
  if position(n in d) = 0 then raise exception 'cs_match가 예상과 다름'; end if;
  execute replace(d, n, 'aliases is not null and cardinality(aliases) > 0 and nm = any(select cs_norm(x) from unnest(aliases) x)');
end $do$;
drop index if exists public.people_cs_norm_aliases;
drop index if exists public.topics_cs_norm_work_title;
drop function if exists public.cs_norm_arr(text[]);
