-- 389 성우를 사이트 전체에서 뺌(12/22 David: "성우는 이 사이트 전체 DB에서 제외해야돼. 매칭해서도 안돼")
-- 까닭: 배우 풀을 TMDB 인기 배우로 채우며 성우가 함께 들어왔음(TMDB는 성우도 Acting으로 분류).
-- 기준: 이름이나 직업 표시가 아니라 출연 기록의 비율(voice_rule). 목소리 출연과 실사 출연을 세어
--   voice = 목소리 출연 5편 이상, 전체의 70% 이상, 목소리와 실사 가운데 목소리가 90% 이상(목소리 10편 미만이면 실사가 하나도 없어야 함)
--   look  = 목소리가 60% 이상이거나 애니메이션 3~4편뿐인 사람. 숨기지 않고 사람이 볼 때까지 그대로 둠
--   그 밖은 no. 배우가 애니메이션에 목소리로 나온 기록 때문에 빠지지 않음
-- 숨김은 379의 장치(person_screen, blocked, in_set 내림)를 그대로 씀. 지우지 않으므로 voice_unhide(tmdb)로 되돌림
-- 처음에는 끈 채로 넣고, 출연 기록을 다 센 뒤 select voice_apply(true)로 명단과 영향을 보고 켬
-- 끄기: update app_config set v = '{"on":false}' where k = 'voice_screen' (새로 숨기지 않음. 이미 숨긴 사람은 그대로)
insert into app_config(k, v) values ('voice_screen', '{"on":false}') on conflict (k) do nothing;

create table if not exists public.voice_stat (
  tmdb_id bigint primary key, n int not null, a int not null, l int not null,
  st text not null check (st in ('voice', 'look', 'no', 'ok')), -- ok: 사람이 배우로 확인함(다시 걸리지 않음)
  prev jsonb, at timestamptz not null default now()
);
alter table public.voice_stat enable row level security;
revoke all on public.voice_stat from public, anon, authenticated;

alter table public.person_screen add column if not exists why text not null default 'adult';

create or replace function public.voice_rule(n int, a int, l int) returns text
language sql immutable set search_path to 'public' as $function$
  select case when a >= 5 and a * 10 >= n * 7 and a * 10 >= (a + l) * 9 and (a >= 10 or l = 0) then 'voice'
              when (a >= 5 and a * 10 >= (a + l) * 6 and a * 2 >= n) or (a >= 3 and l = 0 and a = n) then 'look' else 'no' end $function$;

-- 아직 안 본 사람, 본 지 120일 지난 사람
create or replace function public.voice_todo(lim int default 300) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(z.t), '[]') from (
    select x.t from (select tmdb_id::bigint t, pop from people where tmdb_id is not null and merged_into is null
                     union all select tmdb_id::bigint, pop from cast_pool where tmdb_id is not null) x
      left join voice_stat v on v.tmdb_id = x.t
      where v.tmdb_id is null or (v.at < now() - interval '120 days' and v.st in ('no', 'look'))
      group by x.t, v.tmdb_id order by (v.tmdb_id is null) desc, max(x.pop) desc nulls last limit lim) z $function$;

-- 성우로 판정된 사람 숨기기. people에 있으면 379의 adult_hide, 후보 풀에만 있으면 풀과 후보를 직접
create or replace function public.voice_apply(p_dry boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare ids bigint[]; r jsonb; k int; c int;
begin
  if not p_dry and not coalesce((select v->'on' = 'true'::jsonb from app_config where app_config.k = 'voice_screen'), false) then return jsonb_build_object('off', true); end if;
  perform pg_advisory_xact_lock(hashtext('voice_apply'));
  select array_agg(p.id) into ids from voice_stat s join people p on p.tmdb_id = s.tmdb_id and p.merged_into is null
    where s.st = 'voice' and not exists (select 1 from person_screen x where x.person_id = p.id and x.status in ('hidden', 'ok'));
  if p_dry then
    return jsonb_build_object('people', coalesce(array_length(ids, 1), 0),
      'pool', (select count(*) from cast_pool cp join voice_stat s on s.tmdb_id = cp.tmdb_id and s.st = 'voice' where cp.person_id is null and not coalesce(cp.blocked, false)),
      'cands', (select count(*) from candidates ca left join cast_pool cp on cp.id = ca.pool_id left join people p on p.id = ca.person_id
                 where ca.in_set and exists (select 1 from voice_stat s where s.st = 'voice' and s.tmdb_id in (cp.tmdb_id, p.tmdb_id))),
      'voted', (select count(*) from votes v join candidates ca on ca.id = v.candidate_id join people p on p.id = ca.person_id join voice_stat s on s.tmdb_id = p.tmdb_id and s.st = 'voice'),
      'picked', (select count(*) from fl_pick f join people p on p.id = f.person_id join voice_stat s on s.tmdb_id = p.tmdb_id and s.st = 'voice' where f.dropped_at is null));
  end if;
  update cast_pool cp set person_id = p.id from people p, voice_stat s where s.st = 'voice' and s.tmdb_id = cp.tmdb_id and cp.person_id is null and p.tmdb_id = cp.tmdb_id and p.merged_into is null;
  if ids is not null then
    insert into person_screen(person_id, tier, n, h, why) select p.id, 'strong', s.n, s.a, 'voice' from people p join voice_stat s on s.tmdb_id = p.tmdb_id where p.id = any(ids)
      on conflict (person_id) do update set tier = 'strong', n = excluded.n, h = excluded.h, why = 'voice' where person_screen.status = 'pending';
    r := adult_hide(ids, false);
  end if;
  -- 후보 풀에만 있는 사람
  update voice_stat s set prev = jsonb_build_object('pool', cp.id, 'cands', (select coalesce(jsonb_agg(ca.id), '[]') from candidates ca where ca.pool_id = cp.id and ca.in_set and coalesce(ca.pick_why, '') not like '%공식 발표%'))
    from cast_pool cp where cp.tmdb_id = s.tmdb_id and s.st = 'voice' and cp.person_id is null and not coalesce(cp.blocked, false);
  update candidates ca set in_set = false from cast_pool cp join voice_stat s on s.tmdb_id = cp.tmdb_id and s.st = 'voice'
    where ca.pool_id = cp.id and cp.person_id is null and ca.in_set and coalesce(ca.pick_why, '') not like '%공식 발표%';
  get diagnostics c = row_count;
  update cast_pool cp set blocked = true from voice_stat s where s.tmdb_id = cp.tmdb_id and s.st = 'voice' and not coalesce(cp.blocked, false);
  get diagnostics k = row_count;
  return jsonb_build_object('people', coalesce(array_length(ids, 1), 0), 'hide', r, 'pool', k, 'pool_cands', c);
end $function$;

create or replace function public.voice_put(rows jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into voice_stat(tmdb_id, n, a, l, st) select x.id, x.n, x.a, x.l, voice_rule(x.n, x.a, x.l) from jsonb_to_recordset(rows) x(id bigint, n int, a int, l int)
    on conflict (tmdb_id) do update set n = excluded.n, a = excluded.a, l = excluded.l, at = now(),
      st = case when voice_stat.st in ('ok', 'voice') then voice_stat.st else excluded.st end;
  return voice_apply();
end $function$;

-- 되돌리기(잘못 숨긴 배우). 숨길 때 바꾼 값만 되돌리고 다시 걸리지 않게 ok로
create or replace function public.voice_unhide(p_tmdb bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare s voice_stat; r jsonb;
begin
  update voice_stat set st = 'ok', at = now() where tmdb_id = p_tmdb returning * into s;
  if not found then return jsonb_build_object('ok', false); end if;
  select jsonb_agg(adult_unhide(p.id)) into r from people p join person_screen x on x.person_id = p.id and x.why = 'voice' and x.status = 'hidden' where p.tmdb_id = p_tmdb;
  if s.prev is not null then
    update cast_pool set blocked = false where id = (s.prev->>'pool')::bigint;
    update candidates set in_set = true where id in (select x::bigint from jsonb_array_elements_text(s.prev->'cands') x);
  end if;
  return jsonb_build_object('ok', true, 'people', r);
end $function$;

-- 어떤 길로도 다시 후보가 되지 않음: people에 없이 후보 풀에만 있는 성우도 막음
create or replace function public.trg_cand_screen() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare pp bigint; kn jsonb; pt bigint;
begin
  if not coalesce(new.in_set, true) or coalesce(new.pick_why, '') like '%공식 발표%' then return new; end if;
  if new.pool_id is not null then select cp.person_id, cp.known, cp.tmdb_id into pp, kn, pt from cast_pool cp where cp.id = new.pool_id; end if;
  if exists(select 1 from person_screen s where s.status = 'hidden' and s.person_id in (new.person_id, pp)) then new.in_set := false; return new; end if;
  if pt is not null and exists(select 1 from voice_stat s where s.tmdb_id = pt and s.st = 'voice') then new.in_set := false; return new; end if;
  if tg_op = 'INSERT' and jsonb_typeof(kn) = 'array'
     and coalesce((select v->'on' = 'true'::jsonb from app_config where k = 'adult_screen'), false)
     and (select count(*) from jsonb_array_elements(kn) x where x->>'t' ~* _adult_rx()) >= 2
     and not exists(select 1 from person_screen s where s.status = 'ok' and s.person_id in (new.person_id, pp)) then new.in_set := false; end if;
  return new;
end $function$;

-- 이미 성우로 판정된 사람이 배우 목록에 새로 만들어지면 처음부터 막힌 채로(person_screen에는 그날 voice_apply가 넣음)
create or replace function public.trg_people_voice() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  if new.tmdb_id is not null and exists(select 1 from voice_stat s where s.tmdb_id = new.tmdb_id and s.st = 'voice') then new.blocked := true; end if;
  return new;
end $function$;
drop trigger if exists z_people_voice on public.people;
create trigger z_people_voice before insert or update of tmdb_id on public.people for each row execute function public.trg_people_voice();

-- 서버에 지금 있는 정의에서 한 곳씩만 바꿈(다른 작업이 고친 내용을 덮지 않게). 바꿀 자리를 못 찾으면 멈춤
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
    if position(e.b in d) > 0 then continue; end if;
    if (length(d) - length(replace(d, e.a, ''))) / length(e.a) <> 1 then raise exception '389: %에서 바꿀 자리를 찾지 못함', e.f; end if;
    execute replace(d, e.a, e.b);
  end loop;
end $do$;

revoke all on function public.voice_rule(int, int, int), public.voice_todo(int), public.voice_apply(boolean), public.voice_put(jsonb), public.voice_unhide(bigint), public.trg_cand_screen(), public.trg_people_voice() from public, anon, authenticated;
grant execute on function public.voice_todo(int), public.voice_put(jsonb), public.voice_apply(boolean), public.voice_unhide(bigint) to service_role;

-- 매일 새로 들어온 사람만 봄(할 일이 없으면 숨기기만 다시 확인). 일요일에는 배우 풀 채우기(16:03 UTC)와 추천(17:07 UTC) 사이
select cron.schedule('dc-voicescan', '25,35,45,55 16 * * *', $$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/voicescan', headers:=jsonb_build_object('Content-Type','application/json','x-buddy-key',(select v from ops_secret where k='buddy_wake')), body:='{"n":400}'::jsonb, timeout_milliseconds:=140000)$$);
