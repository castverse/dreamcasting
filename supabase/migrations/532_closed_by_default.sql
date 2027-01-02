-- 새 함수는 닫힌 채로 시작, 사진 도구 함수 정리, 바깥 링크 클릭 기록. 규칙은 docs/rules/2027-01-02-closed-by-default.md

-- 1. 앞으로 만드는 함수와 시퀀스의 기본 권한(이미 있는 것은 그대로)
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres in schema public grant execute on functions to service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;

-- 2. 사진 도구(tools/face_batch.py 등)가 쓰는 함수: 확인을 한 곳에서, 열쇠는 날마다 바뀜
create or replace function public._face_ok(tok text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(length(tok) >= 32 and exists (select 1 from ops_secret where k in ('face_tok', 'face_tok_prev') and v = tok), false) $$;
revoke execute on function public._face_ok(text) from public, anon, authenticated;

create or replace function public._face_tok_roll() returns boolean language plpgsql security definer set search_path to 'public', 'extensions' as $$
begin
  if exists (select 1 from ops_secret where k = 'face_tok_at' and v::timestamptz > now() - interval '20 hours') then return false; end if;
  insert into ops_secret(k, v) select 'face_tok_prev', v from ops_secret where k = 'face_tok' on conflict (k) do update set v = excluded.v;
  insert into ops_secret(k, v) values ('face_tok', encode(gen_random_bytes(24), 'hex')), ('face_tok_at', now()::text) on conflict (k) do update set v = excluded.v;
  return true;
end $$;
revoke execute on function public._face_tok_roll() from public, anon, authenticated;

do $$ declare r record; d text; n text; begin
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
      and p.proname in ('face_put', 'photo_bw_put', 'poster_face_put', 'poster_face_todo', 'poster_pick_put', 'poster_todo') loop
    d := pg_get_functiondef(r.oid);
    if position('_face_ok(tok)' in d) = 0 then
      n := regexp_replace(d, 'tok is null or tok (<>|is distinct from) \(select v from ops_secret where k ?= ?''face_tok''\)', 'not _face_ok(tok)');
      if n = d then raise exception '% 모양이 다름', r.proname; end if;
      execute n;
    end if;
    execute format('revoke execute on function %s from public, authenticated', r.oid::regprocedure);
    execute format('grant execute on function %s to anon, service_role', r.oid::regprocedure);
  end loop;
  for r in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('face_todo', 'photo_bw_todo') loop
    execute format('revoke execute on function %s from public, authenticated', r.oid::regprocedure);
    execute format('grant execute on function %s to anon, service_role', r.oid::regprocedure);
  end loop;
end $$;

do $$ declare d text; n text; begin
  if to_regprocedure('public._job_cleanup()') is null then return; end if;
  d := pg_get_functiondef('public._job_cleanup'::regproc);
  if position('_face_tok_roll' in d) = 0 then
    n := regexp_replace(d, E'\nbegin\n', E'\nbegin\n  perform public._job_try(''face_tok'', ''select public._face_tok_roll()'');\n');
    if n = d then raise exception '_job_cleanup 모양이 다름'; end if;
    execute n;
  end if;
end $$;

-- 3. 바깥 링크 클릭: 하루 상한 안에서만 적고, 사람의 클릭으로 보기 어려운 줄은 odd에 표시(지우지 않음)
alter table public.out_clicks add column if not exists odd text;
create index if not exists out_clicks_sid_at on public.out_clicks (sid, created_at desc) where sid is not null;
do $$ begin
  if to_regclass('public.edge_limit') is not null then
    insert into edge_limit(fn, per_ip, total) values ('go', 300, 20000) on conflict (fn) do nothing;
  end if;
end $$;
create or replace function public.click_log(p jsonb, p_ip text default '', p_ua text default '') returns text language plpgsql security definer set search_path to 'public' as $$
declare s text := nullif(left(p->>'sid', 40), ''); u text := left(p->>'url', 500); o text; c int;
begin
  if not edge_hit('go', p_ip) then return 'cap'; end if;
  if coalesce(p_ua, '') = '' or p_ua ~* '(^|[^u])bot\M|crawl|spider|slurp|facebookexternalhit|preview|scrap|headless|curl/|wget|python|java/|go-http|httpclient|okhttp|axios|node-fetch|postman' then o := 'bot';
  elsif s is not null then
    if exists (select 1 from out_clicks where sid = s and url = u and created_at > now() - interval '10 minutes') then o := 'dup';
    else
      select count(*) into c from out_clicks where sid = s and created_at > now() - interval '1 day';
      if c >= 60 then o := 'many'; end if;
    end if;
  end if;
  insert into out_clicks(topic_id, partner_id, placement_id, kind, url, sid, page, sponsored, odd)
  values (nullif(p->>'topic_id', ''), p->>'partner_id', (p->>'placement_id')::bigint, left(nullif(p->>'kind', ''), 20), u, s, left(nullif(p->>'page', ''), 40), coalesce((p->>'sponsored')::boolean, false), o);
  return coalesce(o, 'ok');
end $$;
revoke execute on function public.click_log(jsonb, text, text) from public, anon, authenticated;
grant execute on function public.click_log(jsonb, text, text) to service_role;

do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.admin_traffic'::regproc);
  if position('c.odd' in d) = 0 then
    n := replace(d, 'from out_clicks c where ', 'from out_clicks c where c.odd is null and c.test_tag is null and ');
    if n = d then raise exception 'admin_traffic 모양이 다름'; end if;
    execute n;
  end if;
  d := pg_get_functiondef('public.ops_bi'::regproc);
  if position('odd is null' in d) = 0 then
    n := replace(d, 'from out_clicks where ', 'from out_clicks where odd is null and test_tag is null and ');
    if n = d then raise exception 'ops_bi 모양이 다름'; end if;
    execute n;
  end if;
  d := pg_get_viewdef('mart.watch_intent'::regclass);
  if position('o.odd' in d) = 0 then
    n := replace(d, 'WHERE (', 'WHERE o.odd IS NULL AND o.test_tag IS NULL AND (');
    if n = d then raise exception 'watch_intent 모양이 다름'; end if;
    execute 'create or replace view mart.watch_intent as ' || n;
  end if;
end $$;
notify pgrst, 'reload schema';
