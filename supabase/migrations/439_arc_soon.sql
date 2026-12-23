-- 공개 예정작을 작품 도감에(12/23 David: 2027년 편성이 끝났거나 개봉을 알린 작품). 규칙은 docs/rules/2026-12-23-upcoming-works.md
-- day, plat0, land: Edge Function soon이 TMDB에서 채움. h로 시작하는 칸: 방송사나 배급사 발표를 보고 사람이 적은 값. 날짜는 day가 먼저, 없으면 hday
create table if not exists arc_soon(
  key text primary key check (key ~ '^(tv|movie):\d+$'), hand boolean not null default false, hide boolean not null default false,
  day date, plat0 text, land text, hday date, htxt text, hplat text, htitle text, y int, src text, at timestamptz not null default now());
alter table arc_soon enable row level security;
revoke all on arc_soon from public, anon, authenticated;

-- soon: 아직 공개 전. line: 화면에 그대로 쓰는 한 줄("1월 4일 tvN 첫 방송", "하반기 SBS 방송 예정", "북미 6월 4일 개봉")
create or replace view _arc_soon_v as
  select a.key, a.hide, a.d, (not a.hide and (a.d is null or a.d > (now() at time zone 'Asia/Seoul')::date)) soon,
    coalesce(a.d, make_date(a.y, case when a.htxt ~ '^\d+월' then substring(a.htxt from '^\d+')::int when a.htxt = '상반기' then 6 else 12 end, 28)) ord,
    case when a.d is not null then coalesce(a.land || ' ', '') || to_char(a.d, 'FMMM"월 "FMDD"일 "') || coalesce(a.plat || ' ', '') || case when a.key like 'movie:%' then '개봉' when a.air then '첫 방송' else '공개' end
         else coalesce(a.htxt || ' ', '') || coalesce(a.plat || ' ', '') || case when a.key like 'movie:%' then '개봉' when a.air then '방송' else '공개' end || ' 예정' end line
  from (select s.key, s.hide, s.htxt, s.land, coalesce(s.y, extract(year from now())::int) y, coalesce(s.day, s.hday) d, p.plat, coalesce(p.plat ~ '^(tvN|JTBC|MBC|SBS|KBS|ENA|TV조선|채널A|MBN|EBS|OCN)', false) air
        from arc_soon s cross join lateral (select coalesce(s.hplat, s.plat0) plat) p) a;
revoke all on _arc_soon_v from public, anon, authenticated;

create or replace function arc_soon_get(p_key text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('soon', v.soon, 'line', v.line, 'y', w.year) from _arc_soon_v v join ip_work w on w.key = v.key where v.key = p_key and not v.hide $$;
revoke all on function arc_soon_get(text) from public;
grant execute on function arc_soon_get(text) to anon, authenticated;

create or replace function arc_soon_put(p_works jsonb, p_cast jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a int; b int; c int;
begin
  insert into arc_soon as s (key, day, plat0, land, y, src)
    select key, day, plat, land, y, 'tmdb' from jsonb_to_recordset(p_works) as x(key text, day date, plat text, land text, y int)
    on conflict (key) do update set day = excluded.day, plat0 = excluded.plat0, land = excluded.land, y = case when s.hand then coalesce(s.y, excluded.y) else coalesce(excluded.y, s.y) end, at = now();
  -- 이미 있던 작품은 제목을 건드리지 않고 연도와 포스터만
  insert into ip_work as i (key, grp, title, title_en, year, lang, countries, genres, pop, poster, updated_at)
    select x.key, array['soon'], coalesce(s.htitle, x.title), x.title_en, coalesce(extract(year from coalesce(s.day, s.hday))::int, s.y), x.lang, x.countries, x.genres, x.pop, x.poster, now()
      from jsonb_to_recordset(p_works) as x(key text, title text, title_en text, lang text, countries text[], genres text[], pop numeric, poster text) join arc_soon s on s.key = x.key
    on conflict (key) do update set year = excluded.year, poster = coalesce(excluded.poster, i.poster), pop = excluded.pop, updated_at = now(),
      title = case when i.grp @> array['soon'] then excluded.title else i.title end, genres = case when i.grp @> array['soon'] then excluded.genres else i.genres end;
  get diagnostics a = row_count;
  create temp table if not exists _sc on commit drop as
    select key, tmdb_person, name, coalesce(character, '') as character, ord, gender, profile from jsonb_to_recordset(p_cast) as q(key text, tmdb_person int, name text, character text, ord int, gender smallint, profile text);
  update ip_cast t set character = case when t.character = '' then n.character else t.character end, ord = n.ord, name = n.name, profile = coalesce(n.profile, t.profile)
    from _sc n where t.key = n.key and t.tmdb_person = n.tmdb_person and (select count(*) from ip_cast z where z.key = t.key and z.tmdb_person = t.tmdb_person) = 1;
  insert into ip_cast(key, tmdb_person, name, character, ord, gender, profile)
    select n.* from _sc n where not exists (select 1 from ip_cast t where t.key = n.key and t.tmdb_person = n.tmdb_person) on conflict do nothing;
  get diagnostics b = row_count;
  -- 배우가 바뀐 작품: 새 출연진에 없는 사람은 지우지 않고 맨 뒤로(99) 보내 화면에 쓰지 않음
  update ip_cast t set ord = 99 from ip_work w, _arc_soon_v v
    where w.key = t.key and v.key = t.key and v.soon and w.grp @> array['soon'] and t.ord <> 99 and exists (select 1 from _sc n where n.key = t.key) and not exists (select 1 from _sc n where n.key = t.key and n.tmdb_person = t.tmdb_person);
  -- 공개된 한국 작품은 배우를 people에 잇는 매달 작업(arc_ppl_todo)의 대상이 되게
  update ip_work w set grp = w.grp || array['kr_arc'] from _arc_soon_v v
    where v.key = w.key and v.d is not null and not v.soon and not v.hide and w.lang = 'ko' and w.grp @> array['soon'] and not w.grp @> array['kr_arc'] and not '애니메이션' = any(w.genres) and (select count(*) from ip_cast c where c.key = w.key) >= 4;
  get diagnostics c = row_count;
  return jsonb_build_object('works', a, 'cast', b, 'opened', c);
end $$;
revoke all on function arc_soon_put(jsonb, jsonb) from public, anon, authenticated;
grant execute on function arc_soon_put(jsonb, jsonb) to service_role;

-- 도감에 나오는 작품: 올해까지는 포스터가 있는 작품, 내년은 arc_soon에 있는 작품만(포스터가 없어도 글자 표지로). hide면 어느 해든 뺌
create or replace view _arc_work_v as
  select w.key, w.title, w.year, w.poster, w.lang, w.pop, w.genres, coalesce(s.soon, false) soon, s.ord, s.line
  from ip_work w left join _arc_soon_v s on s.key = w.key
  where w.year between 1950 and extract(year from now() at time zone 'Asia/Seoul')::int + 1 and not _arc_skip(w.genres)
    and case when s.key is null then w.poster is not null and w.year <= extract(year from now() at time zone 'Asia/Seoul')::int else not s.hide end;
revoke all on _arc_work_v from public, anon, authenticated;

create or replace function public.arc_year_counts(p_genre text default null::text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_array(year, n) order by year), '[]') from (
    select year, count(*) n from _arc_work_v where coalesce(p_genre, '') = '' or genres && _arc_gen(p_genre) group by year) a $$;

create or replace function _arc_leads(p_key text) returns text language sql stable security definer set search_path to 'public' as $$
  select string_agg(n, ', ' order by o) from (select coalesce((select p.name from people p where p.tmdb_id = c.tmdb_person and p.merged_into is null order by p.id limit 1), c.name) n, c.ord o
    from ip_cast c where c.key = p_key and c.ord < 99 and not exists (select 1 from people b where b.tmdb_id = c.tmdb_person and coalesce(b.blocked, false)) order by c.ord limit 2) z $$;
revoke all on function _arc_leads(text) from public, anon, authenticated;

-- 순서: 공개된 작품은 전과 같이(한국 작품, 인기), 그 뒤에 공개 예정작을 날짜순으로. s: 공개일 한 줄, l: 포스터가 없는 작품의 글자 표지에 쓸 주연
create or replace function public.arc_works(p_year integer, p_genre text default null::text, p_lim integer default 30, p_off integer default 0) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with w as materialized (select * from _arc_work_v where year = p_year and (coalesce(p_genre,'') = '' or genres && _arc_gen(p_genre)))
  select jsonb_build_object('n', (select count(*) from w), 'items', coalesce((select jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster)
      || case when soon then jsonb_build_object('s', line) else '{}'::jsonb end
      || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by o) from
    (select *, row_number() over (order by soon, case when soon then ord end, (lang = 'ko') desc, pop desc nulls last, key) o from w order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0)) z), '[]')) $$;


-- 다른 함수는 서버에 있는 정의에서 필요한 줄만 바꿈(찾는 줄이 없으면 멈춤)
do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('_arc_meta_calc', $a$select year, lang from ip_work where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)$a$, $b$select year, lang from _arc_work_v$b$),
    -- 배우 도감의 "최근 작품"과 대표작에 아직 공개되지 않은 작품이 나오지 않게
    ('_arc_ppl_x_calc', $a$from c where year <= extract(year from now())::int order by id$a$, $b$from c where year <= extract(year from now())::int and not exists (select 1 from _arc_soon_v v where v.key = c.key and v.soon) order by id$b$),
    ('arc_people', $a$where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres)$a$, $b$where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres) and not exists (select 1 from _arc_soon_v v where v.key = w.key and v.soon)$b$),
    ('arc_find', $a$jsonb_agg(jsonb_build_object('k',key,'t',title,'y',year,'p',poster) order by ex desc, pop desc nulls last) into w$a$, $b$jsonb_agg(jsonb_build_object('k',key,'t',title,'y',year,'p',poster) || case when poster is null then jsonb_build_object('l', _arc_leads(key)) else '{}'::jsonb end order by ex desc, pop desc nulls last) into w$b$),
    ('arc_find', $a$and poster is not null order by (s_n = n)$a$, $b$and (poster is not null or exists (select 1 from arc_soon a where a.key = ip_work.key and not a.hide)) order by (s_n = n)$b$),
    ('rate_work', $a$if yr is not null and yr > extract(year from now())::int then$a$, $b$if (yr is not null and yr > extract(year from now())::int) or exists (select 1 from _arc_soon_v v where v.key = med || ':' || tid and v.soon) then$b$)
  ) x(f, a, b) loop
    select pg_get_functiondef(oid) into strict d from pg_proc where pronamespace = 'public'::regnamespace and proname = r.f;
    if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception '바꿀 줄을 찾지 못함: %', r.f; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;

-- 처음 넣는 2027년 작품: 방송사, OTT, 배급사가 2027년이라고 알렸지만 TMDB에 날짜가 없는 작품(12/23 확인). 제목과 출연진은 soon이 TMDB 번호로 채움
insert into arc_soon(key, htxt, hplat, hand, y, src) select k, t, p, true, 2027, '2027 라인업 발표' from (values
  ('tv:322472', '하반기', 'tvN'),
  ('tv:320320', '하반기', 'tvN'),
  ('tv:315102', '하반기', 'tvN'),
  ('tv:312382', null, 'tvN'),
  ('tv:329484', null, 'tvN'),
  ('tv:315965', null, 'tvN'),
  ('tv:325295', null, 'tvN'),
  ('tv:314846', null, 'tvN'),
  ('tv:321946', null, 'tvN'),
  ('tv:298274', null, 'tvN'),
  ('tv:305455', '상반기', 'JTBC'),
  ('tv:310389', null, 'MBC'),
  ('tv:322598', null, 'MBC'),
  ('tv:339275', null, 'MBC'),
  ('tv:344258', null, 'MBC'),
  ('tv:317322', '하반기', 'MBC'),
  ('tv:326125', null, 'MBC'),
  ('tv:314925', null, 'MBC'),
  ('tv:326974', null, 'SBS'),
  ('tv:340092', null, 'SBS'),
  ('tv:326300', '하반기', 'SBS'),
  ('tv:326971', '하반기', 'SBS'),
  ('tv:319921', '2월', 'SBS'),
  ('tv:315852', null, 'SBS'),
  ('tv:302985', null, 'SBS'),
  ('tv:317467', null, 'KBS'),
  ('tv:328413', '3월', 'ENA'),
  ('tv:327895', '4월', 'ENA'),
  ('tv:318877', '5월', 'ENA'),
  ('tv:318962', '7월', 'ENA'),
  ('tv:345294', '8월', 'ENA'),
  ('tv:331387', '10월', 'ENA'),
  ('tv:322590', '11월', 'ENA'),
  ('tv:318148', '상반기', '디즈니+'),
  ('tv:313278', null, '디즈니+'),
  ('tv:315585', null, '디즈니+'),
  ('tv:313751', null, '디즈니+'),
  ('tv:306214', null, '디즈니+'),
  ('tv:318427', null, '티빙'),
  ('tv:307471', null, '티빙'),
  ('tv:317681', null, '티빙'),
  ('tv:322492', null, '티빙'),
  ('tv:324876', null, '티빙'),
  ('movie:1683737', '2월', null),
  ('movie:1249415', null, null),
  ('movie:829202', null, null),
  ('movie:1619996', null, null)
) v(k, t, p) on conflict (key) do nothing;

-- 매주 목요일 05:11 UTC에 날짜, 포스터, 출연진을 새로 받음
select cron.schedule('dc-arc-soon', '11 5 * * 4', $c$select public._cron_call('soon', '{"run":true,"dry":false}'::jsonb, 140000)$c$);
