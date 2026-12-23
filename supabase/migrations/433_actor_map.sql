-- 433 한국 배우 보물지도 1단계(12/22 David "최애를 가운데 두고 펼치기"). 설계 문서: 배우 보물지도 제안서, 규칙 docs/rules/2026-12-23-actor-map.md
-- 가까움 = 함께한 작품(출연 비중, 최근일수록 조금 더) 45% + 주연 짝 25% + 함께한 작품의 관객 평가 30%
-- 화면에는 보이는 칸(한 번에 81칸)만 보내고 점수, 순위, 전체 목록은 보내지 않음(데이터 해자)
create table if not exists public.amap_node(person_id bigint primary key, name text not null, photo text not null, died boolean not null default false, built_at timestamptz not null default now());
create table if not exists public.amap_tie(a bigint not null, b bigint not null, s real not null, primary key(a, b));
create index if not exists amap_tie_b on public.amap_tie(b);
create table if not exists public.actor_map(center bigint primary key, ids int[] not null, made_at timestamptz not null default now());
alter table public.amap_node enable row level security;
alter table public.amap_tie enable row level security;
alter table public.actor_map enable row level security;
revoke all on public.amap_node, public.amap_tie, public.actor_map from public, anon, authenticated;

-- 함께 연기한 기록. 예능, 다큐, 어린이, 애니메이션, 공연과 팬미팅 영상, 본인 출연은 뺌
create or replace function public._amap_works(p_ids bigint[]) returns table(work_id bigint, person_id bigint, o int)
language sql stable set search_path to 'public' as $$
  select c.work_id, c.person_id, min(coalesce(k.ord, c.ord))::int
  from credit c join work w on w.id = c.work_id join people p on p.id = c.person_id
  left join lateral (select min(i.ord) ord from ip_cast i where i.tmdb_person = p.tmdb_id and i.key = w.media || ':' || w.tmdb_id) k on true
  where c.person_id = any(p_ids) and not coalesce(c.anthology, false)
    and not _arc_skip(w.genres) and not (coalesce(w.genres, '{}') && array['다큐멘터리', '애니메이션', '음악'])
    and coalesce(c.character, '') !~* '(^|[^a-z])(self|himself|herself|host|mc|cameo appearance)([^a-z]|$)|본인|진행자|목소리|voice'
    and (coalesce(cardinality(w.genres), 0) > 0 or coalesce(c.character, '') <> '')
    and w.title !~* 'concert|fan ?meeting|muster|showcase|comeback|직캠|콘서트|팬미팅|쇼케이스|시상식|어워즈|awards|연기대상|스페셜|메이킹'
  group by 1, 2 $$;

create or replace function public.amap_build() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_ids bigint[]; v_n int; v_e int;
begin
  create temp table _ac on commit drop as
    select p.id, p.name, p.gender g, p.died is not null dead, coalesce(m.photo, _arc_face(p.id)) photo
    from people p join arc_ppl_x x on x.person_id = p.id
    left join lateral (select a.photo from actor_meta a where a.name = p.name and (a.tmdb_id is null or a.tmdb_id = p.tmdb_id) and a.photo <> '' limit 1) m on true
    where p.region = 'kr' and p.merged_into is null and not coalesce(p.blocked, false)
      and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
      and not exists (select 1 from likeness_optout l where l.name = p.name);
  delete from _ac where photo is null;
  select array_agg(id) into v_ids from _ac;
  create temp table _w on commit drop as select * from _amap_works(v_ids);
  delete from _w where person_id in (select person_id from _w group by 1 having count(*) < 3);
  delete from _ac where id not in (select person_id from _w);
  -- 작품 평가: 평가 수 x (평점 - 5)의 백분위. 평가가 없으면 0.15
  create temp table _pf on commit drop as
    with v as (select x->>'type' ty, (x->>'id')::bigint tid, max((x->>'votes')::numeric) v, max((x->>'rating')::numeric) r
        from people p cross join lateral jsonb_array_elements(p.profile->'works') x
        where p.id in (select id from _ac) and jsonb_typeof(p.profile->'works') = 'array' and x->>'id' ~ '^\d+$' and coalesce(x->>'votes', '') ~ '^\d+$' and coalesce(x->>'rating', '') ~ '^[\d.]+$' group by 1, 2),
    k as (select w.id, max(v.v * greatest(v.r - 5, .1)) q from v join work w on w.tmdb_id = v.tid and w.media = case when v.ty = '영화' then 'movie' else 'tv' end where v.v > 0 group by 1)
    select id, percent_rank() over (order by q) pf from k where id in (select work_id from _w);
  create temp table _c on commit drop as
    select z.work_id, z.person_id, z.o, case when z.o is null then .22 when z.o <= 1 then 1 when z.o <= 3 then .75 when z.o <= 6 then .5 when z.o <= 10 then .28 else .12 end bl
    from (select *, row_number() over (partition by work_id order by o nulls last, person_id) rn from _w) z where rn <= 40;
  create index on _c(work_id); analyze _c; analyze _pf; analyze _ac;
  -- 원천이 비거나 크게 줄면 지난 지도를 그대로 둠
  select count(*) into v_n from _ac;
  if v_n < 1000 or v_n < .7 * (select count(*) from amap_node) then raise exception 'amap_build: 배우 수가 너무 적음 %', v_n; end if;
  delete from amap_tie where true;
  insert into amap_tie(a, b, s)
    select a, b, (.45 * t / (t + 1) + .25 * c / (c + .8) + .30 * p / (p + .7))::real from (
      select x.person_id a, y.person_id b,
        sum(x.bl * y.bl * r.rec) t, sum(x.bl * y.bl * r.rec * r.pf) p,
        sum(case when x.o <= 2 and y.o <= 2 then case when x.o <= 1 and y.o <= 1 then 1 else .5 end * case when r.rom and ax.g <> ay.g then 1 else .6 end * (.4 + .6 * r.pf) else 0 end) c
      from _c x join _c y on y.work_id = x.work_id and y.person_id > x.person_id
      join _ac ax on ax.id = x.person_id join _ac ay on ay.id = y.person_id
      join (select w.id, '로맨스' = any(w.genres) rom, case when w.year is null then .7 else .6 + .4 * greatest(0, least(1, (w.year - 2000) / 26.0)) end rec, coalesce(f.pf, .15) pf
            from work w left join _pf f on f.id = w.id) r on r.id = x.work_id
      group by 1, 2) z;
  get diagnostics v_e = row_count;
  delete from amap_node where person_id not in (select id from _ac);
  insert into amap_node(person_id, name, photo, died, built_at) select id, name, photo, dead, now() from _ac
    on conflict (person_id) do update set name = excluded.name, photo = excluded.photo, died = excluded.died, built_at = excluded.built_at;
  select count(*) into v_n from amap_node;
  delete from actor_map where center not in (select person_id from amap_node);
  return jsonb_build_object('n', v_n, 'e', v_e);
end $$;

-- 자리 계산(Edge Function amap)에 넘기는 자료와 받는 자리
create or replace function public.amap_src(p_lim int default 8, p_skip int default 0) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with n as materialized (select person_id id, built_at, (row_number() over (order by person_id) - 1)::int i from amap_node),
  t as (select n.i from n left join actor_map m on m.center = n.id where m.center is null or m.made_at < n.built_at order by n.id limit least(p_lim, 40) offset greatest(p_skip, 0))
  select jsonb_build_object('todo', (select coalesce(jsonb_agg(i), '[]') from t), 'ids', (select jsonb_agg(id order by i) from n),
    'e', case when exists (select 1 from t) then (select jsonb_agg(v) from (select unnest(array[x.i, y.i, round(e.s * 1000)::int]) v from amap_tie e join n x on x.id = e.a join n y on y.id = e.b) q) end) $$;
create or replace function public.amap_put(p jsonb) returns int
language sql security definer set search_path to 'public' as $$
  with r as (insert into actor_map(center, ids, made_at) select (x->>'c')::bigint, array(select e::int from jsonb_array_elements_text(x->'ids') with ordinality q(e, o) order by o), now() from jsonb_array_elements(p) x
    on conflict (center) do update set ids = excluded.ids, made_at = excluded.made_at returning 1) select count(*)::int from r $$;
create or replace function public.amap_kick(p_calls int default 3) returns int
language plpgsql security definer set search_path to 'public' as $$
declare v int; i int;
begin
  select count(*) into v from amap_node n left join actor_map m on m.center = n.person_id where m.center is null or m.made_at < n.built_at;
  if (select max(built_at) from amap_node) < now() - interval '1 day' then return v; end if; -- 하루가 지나도 못 만든 자리는 다음 주에
  for i in 0 .. least(p_calls, ceil(v / 8.0)::int) - 1 loop
    perform net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/amap', headers := jsonb_build_object('Content-Type', 'application/json', 'x-buddy-key', (select o.v from ops_secret o where o.k = 'buddy_wake')),
      body := jsonb_build_object('n', 8, 'skip', i * 8), timeout_milliseconds := 50000);
  end loop;
  return v;
end $$;

-- 칸 좌표를 자리 번호로. supabase/functions/amap/layout.ts의 ringCells와 같은 순서(왼쪽 위에서 시계 방향)
create or replace function public._amap_i(x int, y int) returns int language sql immutable set search_path to 'public' as $$
  select case when r = 0 then 1 else (2 * r - 1) * (2 * r - 1) + 1 + case when y = -r and x < r then x + r when x = r and y < r then 2 * r + y + r when y = r and x > -r then 4 * r + r - x else 6 * r + r - y end end
  from (select greatest(abs(x), abs(y)) r) q $$;

-- 지금 보여도 되는 배우인지. 숨김이나 노출 거절은 다음 계산을 기다리지 않고 바로 반영
create or replace function public._amap_ok(p_id bigint) returns boolean language sql stable set search_path to 'public' as $$
  select exists (select 1 from amap_node n join people p on p.id = n.person_id where n.person_id = p_id and p.merged_into is null and not coalesce(p.blocked, false)
    and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden') and not exists (select 1 from likeness_optout l where l.name = p.name)) $$;

-- 화면: 가로세로 9칸 한 묶음. (0,0)이 가운데 묶음
create or replace function public.amap_view(p_center bigint, p_bx int default 0, p_by int default 0) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare v_ids int[]; v_n int; v_r int;
begin
  perform api_quota_hit('amap_view', 200, 300);
  if abs(p_bx) > 6 or abs(p_by) > 6 then return null; end if;
  select ids into v_ids from actor_map m join amap_node n on n.person_id = m.center where m.center = p_center and _amap_ok(p_center);
  if v_ids is null then return jsonb_build_object('none', true); end if;
  v_n := cardinality(array_remove(v_ids, 0));
  v_r := ceil((sqrt(cardinality(v_ids)) - 1) / 2);
  return jsonb_build_object('n', v_n, 'r', v_r, 'c', coalesce((select jsonb_agg(jsonb_build_array(q.x, q.y, n.person_id, n.name, n.photo))
    from (select x, y, v_ids[_amap_i(x, y)] id from generate_series(p_bx * 9 - 4, p_bx * 9 + 4) x, generate_series(p_by * 9 - 4, p_by * 9 + 4) y) q
    join amap_node n on n.person_id = q.id where _amap_ok(q.id)), '[]'));
end $$;

-- 화면: 두 배우가 왜 가까운지. 함께한 작품 이름(최근 순 8편) 또는 둘을 이어 주는 배우
create or replace function public.amap_pair(p_a bigint, p_b bigint) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare v jsonb; v_via jsonb;
begin
  perform api_quota_hit('amap_pair', 300, 600);
  if not (_amap_ok(p_a) and _amap_ok(p_b)) then return null; end if;
  with w as (select * from _amap_works(array[p_a, p_b])),
  s as (select x.work_id, x.o <= 2 and y.o <= 2 ld from w x join w y on y.work_id = x.work_id and y.person_id = p_b where x.person_id = p_a)
  select jsonb_build_object('n', count(*), 'lead', coalesce(bool_or(ld), false), 'w', coalesce(jsonb_agg(jsonb_build_object('t', k.title, 'y', k.year, 'm', k.media, 'id', k.tmdb_id) order by k.year desc nulls last) filter (where rn <= 8), '[]')) into v
  from (select s.ld, k.*, row_number() over (order by k.year desc nulls last) rn from s join work k on k.id = s.work_id) k;
  if (v->>'n')::int = 0 then
    select jsonb_build_object('id', n.person_id, 'n', n.name) into v_via
    from (select case when a = p_a then b else a end c, s from amap_tie where p_a in (a, b)) x
    join (select case when a = p_b then b else a end c, s from amap_tie where p_b in (a, b)) y using (c) join amap_node n on n.person_id = c where _amap_ok(c)
    order by 1 / (x.s + .02) + 1 / (y.s + .02) limit 1;
    v := v || jsonb_build_object('via', v_via);
  end if;
  return v || jsonb_build_object('died', (select died from amap_node where person_id = p_b));
end $$;

revoke execute on function public._amap_works(bigint[]), public.amap_build(), public.amap_src(int, int), public.amap_put(jsonb), public.amap_kick(int), public._amap_i(int, int), public._amap_ok(bigint) from public, anon, authenticated;
grant execute on function public.amap_src(int, int), public.amap_put(jsonb) to service_role;
grant execute on function public.amap_view(bigint, int, int), public.amap_pair(bigint, bigint) to anon, authenticated;

-- 매주 화요일 관계를 다시 계산하고, 자리는 1분에 24명씩 새로 만듦(약 70분, 할 일이 없으면 세기만 함)
select cron.schedule('dc-amap-build', '52 10 * * 2', 'select public.amap_build()');
select cron.schedule('dc-amap-kick', '* * * * *', 'select public.amap_kick(3)');
