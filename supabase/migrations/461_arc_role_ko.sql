-- 12/23 David: 배역 페이지 "이 배우의 다른 작품"의 배역명도 한글로. TMDB 로마자 대신 확인된 한글 이름(tmdb_cache chko:)을 먼저
do $do$
declare d text := pg_get_functiondef('public.arc_role'::regproc); a text := $q$'c', z.ch) order by$q$; b text := $q$'c', coalesce((select t.url from tmdb_cache t where t.k = any(_ch_keys(z.key, z.ch)) and t.url ~ '[가-힣]' limit 1), z.ch)) order by$q$;
begin
  if position(b in d) > 0 then return; end if;
  if position(a in d) = 0 then raise exception 'arc_role: 바꿀 자리를 찾지 못함'; end if;
  execute replace(d, a, b);
end $do$;
