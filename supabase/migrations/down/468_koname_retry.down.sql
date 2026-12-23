do $do$
declare d text := pg_get_functiondef('public.koname_todo'::regproc);
begin
  execute replace(replace(d, $q$from koname_seen s where s.key = w.key and (s.n is not null or s.at > now() - interval '30 minutes'))$q$, 'from koname_seen s where s.key = w.key)'),
    'select key from _kt on conflict (key) do update set at = now()', 'select key from _kt on conflict do nothing');
end $do$;
