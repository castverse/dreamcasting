do $$ begin execute replace(pg_get_functiondef('public.sns_plan_today'::regproc), '''kind'', ''timely''', '''kind'', (array[''rest'',''tagline'',''data'',''trend'',''tagline'',''data'',''play''])[extract(dow from d)::int + 1]'); end $$;
update app_config set v = v || '{"max_posts":2}' where k = 'sns_auto';
