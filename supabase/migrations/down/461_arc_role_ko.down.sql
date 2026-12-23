do $do$
declare d text := pg_get_functiondef('public.arc_role'::regproc); a text := $q$'c', z.ch) order by$q$; b text := $q$'c', coalesce((select t.url from tmdb_cache t where t.k = any(_ch_keys(z.key, z.ch)) and t.url ~ '[가-힣]' limit 1), z.ch)) order by$q$;
begin
  if position(b in d) > 0 then execute replace(d, b, a); end if;
end $do$;
