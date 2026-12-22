-- 389 되돌리기: 숨긴 성우를 모두 되살리고, 고친 함수에서 더한 조건만 뺌
select cron.unschedule('dc-voicescan');
select voice_unhide(tmdb_id) from voice_stat where st = 'voice';
drop trigger if exists z_people_voice on public.people;
drop function if exists public.trg_people_voice();
do $do$
declare e record; d text; hid text := 'exists(select 1 from person_screen sx where sx.person_id = %s and sx.status = ''hidden'')';
begin
  for e in select * from (values
    -- 숨긴 성우와 함께 나온 애니메이션 때문에 다른 사람이 379 명단에 걸리지 않게
    ('public.adult_scan()', 's.status <> ''ok'' and (', 's.status <> ''ok'' and s.why = ''adult'' and ('),
    -- 숨긴 사람의 배우 페이지는 열리지 않음
    ('public.person_page(bigint)', 'from people p where p.id = pid),', 'from people p where p.id = pid and not ' || format(hid, 'p.id') || '),'),
    -- CF 대결, 상상 CF, 분석용 배우 고르기
    ('public.cf_duel_next(text,integer,text)', 'and p.tmdb_id is not null and not exists', 'and p.tmdb_id is not null and not coalesce(p.blocked, false) and not exists'),
    ('public.cf_tg_ok(text)', 'where p.id = substr(tg, 3)::bigint and', 'where p.id = substr(tg, 3)::bigint and not coalesce(p.blocked, false) and'),
    ('public._onb_pick(text,text,integer,text,bigint[])', 'and pe.merged_into is null and', 'and pe.merged_into is null and not coalesce(pe.blocked, false) and'),
    ('public.actor_popular(integer)', 'where t.closed_at is null and', 'where t.closed_at is null and not coalesce(p.blocked, false) and'),
    -- 기사 속 배우 이름 찾기
    ('public.news_names(text)', 'select name from cast_pool union all select name from candidates union all select name from people where merged_into is null',
      'select name from cast_pool where not coalesce(blocked, false) union all select name from candidates where in_set union all select name from people where merged_into is null and not coalesce(blocked, false)')
  ) v(f, a, b) loop
    d := pg_get_functiondef(e.f::regprocedure);
    if position(e.b in d) > 0 then execute replace(d, e.b, e.a); end if;
  end loop;
end $do$;
do $do$
declare d text := pg_get_functiondef('public.trg_cand_screen()'::regprocedure);
begin
  execute replace(d, 'if pt is not null and exists(select 1 from voice_stat s where s.tmdb_id = pt and s.st = ''voice'') then new.in_set := false; return new; end if;', '');
end $do$;
drop function if exists public.voice_put(jsonb), public.voice_apply(boolean), public.voice_unhide(bigint), public.voice_todo(int), public.voice_rule(int, int, int);
delete from person_screen where why = 'voice';
alter table public.person_screen drop column if exists why;
drop table if exists public.voice_stat;
delete from app_config where k = 'voice_screen';
