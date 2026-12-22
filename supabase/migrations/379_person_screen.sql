-- 379 성인물 위주 출연자를 후보와 추천에서 숨김(12/21 David 결정)
-- 까닭: 배우 풀을 TMDB 인기 배우로 채우며 adult 표시만 걸렀는데, 한국 성인물 출연자에게는 그 표시가 없음.
-- 방법: 필모 제목으로 걸러 person_screen에 확인 대기로 쌓고(누구인지는 저장소에 적지 않음), 사람이 확인한 뒤 adult_hide로 숨김. 자동으로 숨기지 않음.
--   strong = 필모가 있고, 성인물 제목 3편 이상이면서 30% 이상(또는 8편 이상이면서 20% 이상)이고, 널리 본 작품(TMDB 평가 200 이상)이 없음. 나머지는 look
-- 숨김은 이미 있는 people.blocked, cast_pool.blocked를 켬(추천, 리그, 응원, 후보 추가가 이미 이 값을 봄) + 후보 in_set 내림 + 걸린 열린 촉은 draft.
--   표는 지우지 않음. 표를 받은 후보도 숨김. 공식 발표 배우만 그대로. 바꾼 값은 person_screen.prev에
-- 스위치 app_config adult_screen(꺼진 채 배포): 켜면 일요일 배우 풀 채우기 뒤에 훑어 새로 걸린 사람을 운영자에게 알리고,
--   확인 전이라도 대표작 4편 중 2편 이상이 걸리는 새 풀 배우는 자동 추천 후보로 들어가지 않음
-- people_merge로 합치기 전에는 두 사람이 person_screen에 있는지 먼저 볼 것
insert into app_config(k, v) values ('adult_screen', '{"on":false}') on conflict (k) do nothing;

create table if not exists public.person_screen (
  person_id bigint primary key references public.people(id) on delete cascade,
  tier text not null check (tier in ('strong','look')),
  status text not null default 'pending' check (status in ('pending','hidden','ok')),
  n int, h int, titles text[], prev jsonb,
  found_at timestamptz not null default now(), decided_at timestamptz, told_at timestamptz
);
alter table public.person_screen enable row level security;
revoke all on public.person_screen from public, anon, authenticated;

-- people.blocked를 공개 키로 읽으면 숨긴 사람 명단이 그대로 나오므로 이 칸만 공개에서 뺌. people에 새 칸을 만들면 grant select(칸)을 따로 줄 것
do $$ declare c text; begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into c from information_schema.columns where table_schema = 'public' and table_name = 'people' and column_name <> 'blocked';
  execute 'revoke select on public.people from anon, authenticated';
  execute 'grant select (' || c || ') on public.people to anon, authenticated';
end $$;

create or replace function public._adult_rx() returns text language sql immutable set search_path to 'public' as $function$
  select '섹스(?! ?(앤|에듀|, ?거짓말))|섹시|섹파|출장 ?안마|출장 ?마사지|안마방|오일 ?마사지|가슴 ?큰|수박가슴|젖가슴|새엄마|젊은 ?엄마|친구 ?엄마|엄마 ?친구($| ?[0-9])|처제|(^| |착한|어린)형수|구멍동|스와핑|쓰리섬|룸녀|룸싸롱|화냥|여관(엄마|발)|옷 ?(잘 )?벗|음란(?!서생)|야한(?! ?사진관)|색 ?밝히|색녀|욕정|비뇨기과|여자 하숙집|하숙집 여자|정사 ?:|성인 ?(신고식|용품|샵|배우)|알몸|(^| )발정|불륜|콜걸|유부녀|음탕|떡정|떡주는|바람난 여자|여대생 ?출장|장모님의 유혹|의 유혹 ?[0-9]|비밀과외|포르노|High \(School\) On Sex' $function$;

-- 사람마다 (작품 수, 성인물 제목 수). 필모(profile.works)와 후보 풀 대표작(known)을 함께 봄
create or replace function public._adult_works() returns table(pid bigint, t text, v numeric)
language sql stable security definer set search_path to 'public' as $function$
  select z.pid, z.t, max(z.v) from (
    select p.id pid, w->>'title' t, coalesce((w->>'votes')::numeric, 0) v
      from people p cross join lateral jsonb_array_elements(case when jsonb_typeof(p.profile->'works') = 'array' then p.profile->'works' else '[]'::jsonb end) w
      where p.merged_into is null and coalesce(w->>'nf', '') = ''
    union all
    select c.person_id, k->>'t', 0 from cast_pool c cross join lateral jsonb_array_elements(case when jsonb_typeof(c.known) = 'array' then c.known else '[]'::jsonb end) k
      where c.person_id is not null) z
  where z.t is not null group by 1, 2 $function$;

create or replace function public.adult_scan() returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare a int; b int;
begin
  create temp table _aw on commit drop as select w.*, (w.t ~* _adult_rx() and w.v < 200) x from _adult_works() w;
  -- 다시 훑을 때 더는 안 걸리는 확인 대기 줄은 look으로 내림
  update person_screen set tier = 'look' where status = 'pending';
  with s as (
    select pid, count(*) n, count(*) filter (where x) h, max(v) mv, (array_agg(t order by t) filter (where x))[1:12] ti from _aw group by 1 having count(*) filter (where x) >= 2),
  i as (insert into person_screen(person_id, tier, n, h, titles)
    select s.pid, case when n > 4 and ((h >= 3 and h * 10 >= n * 3) or h >= 8) and mv < 200 then 'strong' else 'look' end, n, h, ti
    from s join people p on p.id = s.pid and p.merged_into is null where h * 5 >= n
    on conflict (person_id) do update set tier = excluded.tier, n = excluded.n, h = excluded.h, titles = excluded.titles where person_screen.status = 'pending'
    returning 1) select count(*) into a from i;
  -- 제목에 티가 안 나는 경우: strong이거나 숨긴 사람 둘 이상이 함께 나온 작품이 필모의 절반 이상
  with aw as (select w.t from _aw w join person_screen s on s.person_id = w.pid and s.status <> 'ok' and (s.tier = 'strong' or s.status = 'hidden') group by 1 having max(w.v) < 60 and count(*) >= 2),
  s as (select w.pid, count(*) n, count(aw.t) h, (array_agg(aw.t order by aw.t) filter (where aw.t is not null))[1:12] ti from _aw w left join aw on aw.t = w.t group by 1),
  i as (insert into person_screen(person_id, tier, n, h, titles)
    select s.pid, 'look', n, h, ti from s join people p on p.id = s.pid and p.merged_into is null where h >= 2 and h * 2 >= n
    on conflict (person_id) do nothing returning 1) select count(*) into b from i;
  drop table _aw;
  return jsonb_build_object('title', a, 'shared', b, 'pending', (select count(*) from person_screen where status = 'pending'));
end $function$;

-- 숨기기. person_screen에 있는 ids만. p_dry가 true(기본)면 바꾸지 않고 수만 돌려줌. 실제로 숨기기 직전에 backup_table로 candidates, cast_pool, pm_market을 백업할 것
drop function if exists public.adult_hide(bigint[]);
create or replace function public.adult_hide(ids bigint[], p_dry boolean default true) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare r jsonb;
begin
  create temp table _ah on commit drop as
    select distinct c.id, c.role_id, s.person_id pid from person_screen s join candidates c on c.person_id = s.person_id or c.pool_id in (select cp.id from cast_pool cp where cp.person_id = s.person_id)
    where s.person_id = any(ids) and s.status <> 'hidden' and c.in_set and coalesce(c.pick_why, '') not like '%공식 발표%';
  create temp table _am on commit drop as
    select distinct m.id, a.pid from pm_market m join _ah a on a.id in (m.a, m.b) where m.status = 'open' and m.kind in ('role', 'vs');
  r := jsonb_build_object('dry', p_dry,
    'people', (select count(*) from person_screen s where s.person_id = any(ids) and s.status <> 'hidden'),
    'cands', (select count(distinct id) from _ah), 'open_cands', (select count(distinct id) from _ah where role_open(role_id)),
    'voted', (select count(distinct a.id) from _ah a join votes v on v.candidate_id = a.id),
    'pm', (select count(distinct id) from _am), 'pm_bets', (select count(*) from pm_bet b where b.market_id in (select id from _am)),
    'thin_open_roles', (select coalesce(jsonb_agg(jsonb_build_object('role', z.role_id, 'left', z.k)), '[]') from (
      select a.role_id, (select count(*) from candidates c where c.role_id = a.role_id and c.in_set and c.id not in (select id from _ah)) k from _ah a group by 1) z where z.k < 3 and role_open(z.role_id)));
  if not p_dry then
    update person_screen s set status = 'hidden', decided_at = now(), prev = jsonb_build_object(
        'people', (select coalesce(p.blocked, false) from people p where p.id = s.person_id),
        'pool', (select coalesce(jsonb_agg(cp.id), '[]') from cast_pool cp where cp.person_id = s.person_id and not coalesce(cp.blocked, false)),
        'cands', (select coalesce(jsonb_agg(a.id), '[]') from _ah a where a.pid = s.person_id),
        'pm', (select coalesce(jsonb_agg(m.id), '[]') from _am m where m.pid = s.person_id))
      where s.person_id = any(ids) and s.status <> 'hidden';
    update people p set blocked = true from person_screen s where s.person_id = p.id and p.id = any(ids) and s.status = 'hidden' and not coalesce(p.blocked, false);
    update cast_pool cp set blocked = true from person_screen s where s.person_id = cp.person_id and cp.person_id = any(ids) and s.status = 'hidden' and not coalesce(cp.blocked, false);
    update candidates set in_set = false where id in (select id from _ah);
    update pm_market m set ref = coalesce(m.ref, '{}'::jsonb) || jsonb_build_object('hide_prev', jsonb_build_object('status', m.status, 'closes_at', m.closes_at, 'at', now())), status = 'draft' where m.id in (select id from _am);
  end if;
  drop table _ah; drop table _am;
  return r;
end $function$;

-- 되돌리기(잘못 숨긴 사람). 숨길 때 바꾼 값만 되돌림. p_to: ok(다시 걸리지 않음) 또는 pending. 촉은 draft로 두고 번호만 돌려줌(마감이 지났을 수 있음)
drop function if exists public.adult_unhide(bigint);
create or replace function public.adult_unhide(pid bigint, p_to text default 'ok') returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare s person_screen; n int;
begin
  select * into s from person_screen where person_id = pid and status = 'hidden';
  if not found then return jsonb_build_object('ok', false); end if;
  update person_screen set status = p_to, decided_at = now() where person_id = pid;
  update people set blocked = (s.prev->>'people')::boolean where id = pid;
  update cast_pool set blocked = false where id in (select x::bigint from jsonb_array_elements_text(s.prev->'pool') x);
  update candidates set in_set = true where id in (select x::bigint from jsonb_array_elements_text(s.prev->'cands') x);
  select count(*) into n from candidates where in_set and id in (select x::bigint from jsonb_array_elements_text(s.prev->'cands') x);
  return jsonb_build_object('ok', true, 'cands', n, 'pm', s.prev->'pm');
end $function$;

-- 숨긴 사람은 어떤 길로도 다시 후보가 되지 않음(공식 발표 배우는 예외). 아직 확인 전인 새 풀 배우는 대표작 2편 이상이 걸리면 자동 추천으로 못 들어감
create or replace function public.trg_cand_screen() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare pp bigint; kn jsonb;
begin
  if not coalesce(new.in_set, true) or coalesce(new.pick_why, '') like '%공식 발표%' then return new; end if;
  if new.pool_id is not null then select cp.person_id, cp.known into pp, kn from cast_pool cp where cp.id = new.pool_id; end if;
  if exists(select 1 from person_screen s where s.status = 'hidden' and s.person_id in (new.person_id, pp)) then new.in_set := false; return new; end if;
  if tg_op = 'INSERT' and jsonb_typeof(kn) = 'array'
     and coalesce((select v->'on' = 'true'::jsonb from app_config where k = 'adult_screen'), false)
     and (select count(*) from jsonb_array_elements(kn) x where x->>'t' ~* _adult_rx()) >= 2
     and not exists(select 1 from person_screen s where s.status = 'ok' and s.person_id in (new.person_id, pp)) then new.in_set := false; end if;
  return new;
end $function$;
drop trigger if exists z_cand_screen on public.candidates;
create trigger z_cand_screen before insert or update of in_set, person_id, pool_id on public.candidates for each row execute function trg_cand_screen();

create or replace function public.adult_tick() returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare r jsonb; k int;
begin
  if not coalesce((select v->'on' = 'true'::jsonb from app_config where app_config.k = 'adult_screen'), false) then return jsonb_build_object('off', true); end if;
  update cast_pool cp set person_id = p.id from people p where cp.person_id is null and cp.tmdb_id is not null and p.tmdb_id = cp.tmdb_id and p.merged_into is null;
  r := adult_scan();
  select count(*) into k from person_screen where status = 'pending' and told_at is null;
  if k > 0 then
    insert into notices(user_id, kind, body, link) select id, 'screen', '후보 자격을 확인할 배우가 ' || k || '명 있어요. Claude에게 "후보 자격 명단 보여 줘"라고 해 주세요', 'admin.html' from profiles where is_admin;
    update person_screen set told_at = now() where status = 'pending' and told_at is null;
  end if;
  return r || jsonb_build_object('told', k);
end $function$;

-- 배우 찾기에서도 빠짐
CREATE OR REPLACE FUNCTION public.people_search(q text)
 RETURNS TABLE(id bigint, name text, fans integer, cands integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  with k as (select btrim(q) q, lower(btrim(q)) l, public.ko_jamo(btrim(q)) j)
  select p.id, p.name, p.fans, (select count(*)::int from candidates c where c.person_id = p.id)
  from people p, k
  where char_length(k.q) >= 1 and p.merged_into is null
    and not exists(select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
    and (p.name ilike '%' || k.q || '%'
      or exists(select 1 from unnest(p.aliases) a where a ilike '%' || k.q || '%')
      or (char_length(k.q) >= 3 and lower(coalesce(p.name_en, '')) like '%' || k.l || '%')
      or (char_length(k.q) >= 3 and k.q ~ '[가-힣]' and p.name_j is not null
          and extensions.levenshtein(left(p.name_j, 60), left(k.j, 60)) <= greatest(1, char_length(k.j) / 4)))
  order by (p.name = k.q or k.q = any(p.aliases)) desc, (p.name ilike '%' || k.q || '%') desc, (p.tmdb_id is not null) desc, 4 desc, 3 desc, p.pop desc nulls last limit 20 $function$;

revoke all on function public._adult_rx(), public._adult_works(), public.adult_scan(), public.adult_hide(bigint[], boolean), public.adult_unhide(bigint, text), public.adult_tick(), public.trg_cand_screen() from public, anon, authenticated;
grant execute on function public.adult_scan(), public.adult_hide(bigint[], boolean), public.adult_unhide(bigint, text), public.adult_tick() to service_role;

-- 배우 풀 채우기(일요일 16:03 UTC)와 추천(17:07 UTC) 사이, 주 1회. 스위치가 꺼져 있으면 바로 끝남
select cron.schedule('dc-adult-screen', '41 16 * * 0', 'select public.adult_tick()');
