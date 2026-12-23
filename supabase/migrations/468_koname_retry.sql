-- 12/23 David 승인: 실패한 작품(koname_seen.n이 빈 줄)은 지우지 않아도 30분 뒤 다시 찾게
do $do$
declare d text := pg_get_functiondef('public.koname_todo'::regproc);
  a text := 'from koname_seen s where s.key = w.key)'; b text := $q$from koname_seen s where s.key = w.key and (s.n is not null or s.at > now() - interval '30 minutes'))$q$;
  c text := 'select key from _kt on conflict do nothing'; e text := 'select key from _kt on conflict (key) do update set at = now()';
begin
  if position(b in d) > 0 then return; end if;
  if position(a in d) = 0 or position(c in d) = 0 then raise exception 'koname_todo: 바꿀 자리를 찾지 못함'; end if;
  execute replace(replace(d, a, b), c, e);
end $do$;
