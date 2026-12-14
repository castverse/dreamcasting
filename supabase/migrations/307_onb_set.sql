-- 307 (12/13 David): 첫 온보딩 "캐스팅 DNA 분석" 세트. 로그인 없이 누구나(anon). 열린 판의 공개 데이터만 돌려줌(득표 집계 없음, 해자 원칙)
create or replace function public._has_photo(n text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from tmdb_cache k where k.k = 'p:' || n and k.url is not null) or exists(select 1 from actor_meta m where m.name = n and m.face is not null)
$$;
-- 배우 한 명의 연기 결 네 축(film_type 3편 이상)과 인기 단계(-1 원석, 0 중간, 1 스타)
create or replace function public._onb_actor(p_pid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with pc as (select public._taste_pop_cut() c), ft as (
    select avg(case substr(f.code,1,1) when 'W' then 1 else -1 end) wc, avg(case substr(f.code,2,1) when 'L' then 1 else -1 end) ld,
           avg(case substr(f.code,3,1) when 'M' then 1 else -1 end) mp, avg(case substr(f.code,4,1) when 'G' then 1 else -1 end) ga
    from film_type f where f.person_id = p_pid and f.code is not null having count(*) >= 3)
  select jsonb_build_object(
    'ft', (select jsonb_build_array(round(wc::numeric,2), round(ld::numeric,2), round(mp::numeric,2), round(ga::numeric,2)) from ft),
    'st', (select case when pe.pop is null then null when pe.pop >= (pc.c->>'p80')::real then 1 when pe.pop <= (pc.c->>'p50')::real then -1 else 0 end from people pe, pc where pe.id = p_pid))
$$;
revoke all on function public._onb_actor(bigint) from public, anon, authenticated;
create or replace function public.onb_set() returns jsonb language sql security definer set search_path to 'public' as $$
with samp as (select r.id from roles r where r.rtype is not null and coalesce(r.kind,'actor') = 'actor' and role_open(r.id) order by random() limit 120),
r0 as (
  select r.id, r.ch, r.orig, r.rtype, t.id tid, t.title, t.cat, rc.card,
    (select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name,
        'gap', (select x->>'orig_gap' from jsonb_array_elements(coalesce(rc.card->'cands','[]'::jsonb)) x where (x->>'id')::bigint = c.id limit 1),
        'pop', (select max(p.pop) from cast_pool p where p.name = c.name)) || coalesce(public._onb_actor(c.person_id), '{}'::jsonb) order by random())
     from (select c.* from candidates c where c.role_id = r.id and c.in_set and _has_photo(c.name) and not _name_amb(c.name) order by random() limit 4) c) cands
  from roles r join topics t on t.id = r.topic_id left join role_card rc on rc.role_id = r.id
  where r.id in (select id from samp) and role_open(r.id) and r.rtype is not null and coalesce(r.kind,'actor') = 'actor' and t.closed_at is null and t.opens_at <= now()
    -- 12/13 David: 실화(bio)는 이미 그 인물을 연기한 배우가 있어 빼고, 리메이크(k2)는 원작이 15년 이상 된 작품만
    and coalesce(t.cat,'') <> 'bio'
    and (t.cat <> 'k2' or coalesce(substring(t.work->>'year' from '^[0-9]{4}')::int, 9999) <= extract(year from now())::int - 15)
), r1 as (select * from r0 where jsonb_array_length(coalesce(cands,'[]')) >= 3),
pick as (  -- 서로 다른 줄(WL, WD, CL, CD)에서 하나씩
  select distinct on (left(rtype,2)) * from r1 order by left(rtype,2), random()
), roles3 as (select * from pick order by random() limit 3),
vs3 as (
  select distinct on (right(rtype,2)) * from r1 where id not in (select id from roles3) order by right(rtype,2), random()
), recs as (
  select distinct on (r.rtype) r.rtype, jsonb_build_object('rid', r.id, 'ch', r.ch, 'tid', t.id, 'title', t.title, 'cat', t.cat) j from roles r join topics t on t.id = r.topic_id where r.rtype is not null and coalesce(r.kind,'actor') = 'actor' and t.closed_at is null and t.opens_at <= now() and role_open(r.id) and coalesce(t.cat,'') <> 'bio' order by r.rtype, random()
), mk as (
  select fp.cost, pe.name, (select max(p.pop) from cast_pool p where p.name = pe.name) pop, pe.id pid,
    row_number() over (partition by case when fp.cost >= 24 then 3 when fp.cost >= 12 then 2 else 1 end order by random()) rn,
    case when fp.cost >= 24 then 3 when fp.cost >= 12 then 2 else 1 end band
  from fl_price fp join people pe on pe.id = fp.person_id
  where fp.round = (select max(round) from fl_price) and pe.merged_into is null and _has_photo(pe.name) and not _name_amb(pe.name)
)
select jsonb_build_object(
  'roles', (select jsonb_agg(jsonb_build_object('rid', id, 'ch', ch, 'orig', orig, 'rtype', rtype, 'tid', tid, 'title', title, 'cat', cat, 'sum', card->>'summary', 'cands', cands)) from roles3),
  'vs', (select jsonb_agg(jsonb_build_object('rid', id, 'ch', ch, 'orig', orig, 'rtype', rtype, 'tid', tid, 'title', title, 'cat', cat, 'cands', (select jsonb_agg(e) from (select e from jsonb_array_elements(cands) e limit 2) z))) from (select * from vs3 order by random() limit 3) v),
  'chok', (select jsonb_build_object('id', m.id, 'q', m.q, 'a', m.la, 'b', m.lb) from pm_market m where m.status = 'open' and m.kind = 'hx' and _has_photo(m.la) and _has_photo(m.lb) order by random() limit 1),
  'market', (select jsonb_agg(jsonb_build_object('name', name, 'cost', cost, 'pop', pop) || coalesce(public._onb_actor(pid), '{}'::jsonb) order by cost desc) from mk where (band = 3 and rn <= 3) or (band = 2 and rn <= 3) or (band = 1 and rn <= 3)),
  'recs', (select jsonb_object_agg(rtype, j) from recs),
  'fresh', (select jsonb_agg(jsonb_build_object('tid', id, 'title', title, 'cat', cat) order by opens_at desc) from (select id, title, cat, opens_at from topics where closed_at is null and opens_at <= now() and opens_at > now() - interval '14 days' order by opens_at desc limit 12) f)
)
$$;
revoke all on function public.onb_set() from public;
grant execute on function public.onb_set() to anon, authenticated;
revoke all on function public._has_photo(text) from public, anon, authenticated;
-- 이름으로 인기도를 찾는 질의가 cast_pool 전체를 훑었음(onb_set 2.3초)
create index if not exists cast_pool_name_idx on public.cast_pool (name);
