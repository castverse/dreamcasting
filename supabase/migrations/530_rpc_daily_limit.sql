-- 공개 함수의 하루 상한을 한 곳에서. 규칙은 docs/rules/2027-01-02-rpc-limit.md
create table if not exists public.rpc_limit (
  fn text primary key, per_user int not null, per_ip int not null, was_stable boolean not null default false);
create unlogged table if not exists public.rpc_tick (
  k text not null, fn text not null, day date not null, s smallint not null, n int not null, primary key (k, fn, day, s));
alter table public.rpc_limit enable row level security;
alter table public.rpc_tick enable row level security;
revoke all on public.rpc_limit, public.rpc_tick from public, anon, authenticated;

insert into public.rpc_limit(fn, per_user, per_ip)
select f, 200, 600 from unnest(array['vs_legacy','onb_set','onb_seats','arc_year_covers','year_recap','first_vs','arc_today','first_pick4','person_sheet_topics']) f
union all
select f, 200, 200 from unnest(array['photo_bw_todo','poster_todo','poster_face_todo','face_todo','face_put','photo_bw_put','poster_pick_put','poster_face_put']) f
union all
select f, 1000, 3000 from unnest(array['fan_board','news_feed','cast_links','person_trivia']) f
union all
select f, 600, 1500 from unnest(array['arc_find','work_search','fl_market','fl_trend','people_search','cf_duel_next','first_deck','vote_deck','first_actors','pm_feed','fan_home','actor_loop',
  'pick3_suggest','fan_actor_suggest','people_suggest','vs_pair','arc_role','seed_deck','rel_roles','ai_inbox','arc_people','arc_roles','my_taste_profile','arc_works','role_catalog','arc_year_counts',
  'user_page','votes_dna','work_trivia','duel_next','vs_special','round_board','agent_league','first_roles','me_identity','costars','person_page','actor_fan','season_now','my_taste','work_reunion',
  'first_works','pick3_role_search','pick3_work_search','dna_save','actor_transform','fan_counts','person_news_facts','person_upcoming','fan_roles','season_report']) f
on conflict (fn) do nothing;
delete from public.rpc_limit l where not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = l.fn);
update public.rpc_limit l set was_stable = true
  where exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = l.fn and p.provolatile = 's');

-- 모든 요청 앞에서 한 번 불림. 표 rpc_limit에 있는 함수만 셈
create or replace function public._req_gate() returns void language plpgsql security definer set search_path to 'public' as $$
declare
  p text := current_setting('request.path', true);
  l rpc_limit;
  k0 text;
  d date;
  c int;
begin
  if p is null or left(p, 5) <> '/rpc/' then return; end if;
  if position('%' in p) > 0 then raise sqlstate 'PT400' using message = 'bad_path'; end if;
  select * into l from rpc_limit where fn = rtrim(substr(p, 6), '/');
  if l.fn is null or coalesce(auth.role(), '') = 'service_role' then return; end if;
  if coalesce(current_setting('request.method', true), 'POST') <> 'POST' then raise sqlstate 'PT405' using message = 'use_post'; end if;
  if current_setting('transaction_read_only') = 'on' then return; end if;
  begin
    k0 := _api_client();
    if k0 = 'ip:srv' then return; end if;
    d := (now() at time zone 'Asia/Seoul')::date;
    -- 같은 주소의 여러 사람이 서로 기다리지 않게 16칸에 나눠 셈
    insert into rpc_tick as t (k, fn, day, s, n) values (k0, l.fn, d, pg_backend_pid() % 16, 1)
      on conflict (k, fn, day, s) do update set n = t.n + 1;
    select sum(n) into c from rpc_tick where k = k0 and fn = l.fn and day = d;
    if c > (case when left(k0, 3) = 'ip:' then l.per_ip else l.per_user end) then
      raise sqlstate 'PT429' using message = 'rate_limited', hint = 'daily limit';
    end if;
  exception
    when sqlstate 'PT429' then raise;
    when others then null; -- 셈이 실패해도 화면은 그대로 나오게
  end;
end $$;
revoke execute on function public._req_gate() from public;
grant execute on function public._req_gate() to anon, authenticated, service_role;

-- 읽기 전용 실행에서는 셀 수 없으므로 volatile로
do $$ declare r record; begin
  for r in select p.oid::regprocedure f from pg_proc p join rpc_limit l on l.fn = p.proname where p.pronamespace = 'public'::regnamespace and p.provolatile = 's' loop
    execute format('alter function %s volatile', r.f);
  end loop;
end $$;

-- 매일 서버 점검은 volatile로 바뀐 읽기 함수도 계속 봄, 지난 셈은 매일 정리에서 지움
do $$ declare d text; a text; begin
  d := pg_get_functiondef('public.health_check'::regproc);
  a := 'p.provolatile in (''s'',''i'')';
  if position('rpc_limit' in d) = 0 then
    if position(a in d) = 0 then raise exception 'health_check 모양이 다름'; end if;
    execute replace(d, a, '(p.provolatile in (''s'',''i'') or exists (select 1 from rpc_limit rl where rl.fn = p.proname and rl.was_stable))');
  end if;
end $$;
create or replace function public._rpc_tick_purge() returns int language sql security definer set search_path to 'public' as $$
  with x as (delete from rpc_tick where day < (now() at time zone 'Asia/Seoul')::date - 1 returning 1) select count(*)::int from x $$;
revoke execute on function public._rpc_tick_purge() from public, anon, authenticated;
do $$ declare d text; begin
  if to_regprocedure('public._job_cleanup()') is null then return; end if;
  d := pg_get_functiondef('public._job_cleanup'::regproc);
  if position('rpc_tick' in d) = 0 then
    execute regexp_replace(d, E'\nbegin\n', E'\nbegin\n  perform public._job_try(''rpc_tick'', ''select public._rpc_tick_purge()'');\n');
  end if;
end $$;

alter role authenticator set pgrst.db_pre_request = 'public._req_gate';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
