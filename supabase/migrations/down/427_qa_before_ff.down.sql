-- 427 되돌리기: 바꾼 줄만 원래대로
do $$
declare p record; d text;
begin
  for p in select * from (values
    ('public.vs_pair(text,text,bigint[])', ' and (t.closes_at is null or t.closes_at > now()) and r.stage', ' and r.stage'),
    ('public.pm_feed(integer)', $a$(t0.closed_at is null and coalesce((select (v->>'on')::boolean from app_config where k = 'pm_role'), true))$a$, 't0.closed_at is null'),
    ('public.actor_links(bigint)', $a$ and (m.kind <> 'role' or coalesce((select (v->>'on')::boolean from app_config where k = 'pm_role'), true)) and (m.closes_at$a$, ' and (m.closes_at'),
    ('public.pm_settle()', $a$mn := coalesce((select (v->>'min')::int from app_config where k = 'pm_role'), 10);$a$, 'mn := 10;'),
    ('public.user_page(text)', ' + (select count(*) from votes_archive va where va.user_id = u), ''decided''', ', ''decided''')
  ) x(fn, a, b) loop
    d := pg_get_functiondef(p.fn::regprocedure);
    execute replace(d, p.a, p.b);
  end loop;
end $$;
-- app_config pm_role 줄은 남겨 둠(읽는 곳이 없어 영향 없음)
