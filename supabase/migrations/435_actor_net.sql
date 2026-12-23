-- 435 배우 보물지도를 노드와 선으로(12/22 PT David "박스 형태보다는 노드와 선 형태로", "6단계면 만난다는 느낌"). 규칙 docs/rules/2026-12-23-actor-map.md
-- 선 = 함께한 작품. w 대표 작품, mj 둘 다 주요 배역(출연 순서 7번째 안)으로 나온 작품이 있음
-- 점수, 순위, 전체 목록은 보내지 않음(선의 굵기 1~3단계와 화면에 그릴 31명까지만)
alter table public.amap_tie add column if not exists w bigint, add column if not exists mj boolean not null default false;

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
  insert into amap_tie(a, b, s, w, mj)
    select a, b, (.45 * t / (t + 1) + .25 * c / (c + .8) + .30 * p / (p + .7))::real, w, mj from (
      select x.person_id a, y.person_id b,
        (array_agg(x.work_id order by x.bl * y.bl * r.rec * (.3 + r.pf) desc))[1] w, coalesce(bool_or(greatest(x.o, y.o) <= 6 and x.o is not null and y.o is not null), false) mj,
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

-- 양쪽 방향으로 읽는 선. 서버 함수만 읽음
create or replace view public.amap_e with (security_invoker = true) as select a, b, s, w, mj from amap_tie union all select b, a, s, w, mj from amap_tie;
revoke all on public.amap_e from public, anon, authenticated;

-- 지금 보이면 안 되는 배우(숨김, 노출 거절, 합침)
create or replace function public._amap_hid() returns bigint[] language sql stable set search_path to 'public' as $$
  select coalesce(array_agg(n.person_id), '{}') from amap_node n left join people p on p.id = n.person_id
  where p.id is null or p.merged_into is not null or coalesce(p.blocked, false) or exists (select 1 from person_screen s where s.person_id = n.person_id and s.status = 'hidden') or exists (select 1 from likeness_optout l where l.name = p.name) $$;

-- 화면: 가운데 배우, 1단계(직접 함께한 배우 10명까지, 한 작품에서 3명까지), 2단계(그 배우들이 이어 주는 배우 20명까지)와 그 사이의 선
create or replace function public.amap_net(p_center bigint) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare v_h bigint[]; v_1 bigint[]; v_2 bigint[] := '{}'; v_near bigint[]; f bigint; v_t bigint[]; v_k int;
begin
  perform api_quota_hit('amap_net', 200, 300);
  v_h := _amap_hid();
  if p_center = any(v_h) or not exists (select 1 from amap_node where person_id = p_center) then return jsonb_build_object('none', true); end if;
  select array_agg(b order by mj desc, s desc) into v_1 from (select b, s, mj from (select b, s, mj, row_number() over (partition by w order by mj desc, s desc) k from amap_e where a = p_center and b <> all(v_h)) q where k <= 3 order by mj desc, s desc limit 10) z;
  if v_1 is null then return jsonb_build_object('none', true); end if;
  select array_agg(b) || p_center into v_near from amap_e where a = p_center;
  for v_k in 1 .. 2 loop
    foreach f in array v_1 loop
      select array[b] into v_t from amap_e where a = f and mj and b <> all(v_near) and b <> all(v_2) and b <> all(v_h) order by s desc limit 1;
      if found then v_2 := v_2 || v_t; end if;
    end loop;
  end loop;
  return jsonb_build_object(
    'n', (select jsonb_agg(jsonb_build_array(n.person_id, n.name, n.photo, q.d) order by q.d, q.o) from (select p_center id, 0 d, 0::bigint o union all select e, 1, o from unnest(v_1) with ordinality u(e, o) union all select e, 2, o from unnest(v_2) with ordinality u(e, o)) q join amap_node n on n.person_id = q.id),
    'l', (select coalesce(jsonb_agg(jsonb_build_array(t.a, t.b, k.title, case when t.s >= .42 then 3 when t.s >= .28 then 2 else 1 end)), '[]') from amap_tie t join work k on k.id = t.w
      where t.a = any(p_center || v_1 || v_2) and t.b = any(p_center || v_1 || v_2) and (t.mj or p_center in (t.a, t.b))));
end $$;

-- 화면: 두 배우를 잇는 가장 짧은 길. p_b가 비면 세 단계 이상 떨어진 배우 한 명을 골라 줌
-- 직접 함께한 작품이 있으면 항상 1단계. 그 밖의 중간 다리는 둘 다 주요 배역인 선만 씀. 같은 길이면 인연이 굵은 쪽
create or replace function public.amap_path(p_a bigint, p_b bigint default null) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare v_h bigint[]; p bigint[]; v_b bigint := p_b; v_ma boolean; v_mb boolean;
begin
  perform api_quota_hit('amap_path', 200, 300);
  v_h := _amap_hid();
  if p_a = any(v_h) or not exists (select 1 from amap_node where person_id = p_a) then return null; end if;
  v_ma := exists (select 1 from amap_e where a = p_a and mj); -- 주요 배역으로 이어진 작품이 없는 배우는 첫 다리만 아무 작품이나
  if v_b is null then
    with n1 as (select b from amap_e where a = p_a and (mj or not v_ma)), n2 as (select distinct e.b from n1 join amap_e e on e.a = n1.b and e.mj)
    select n.person_id into v_b from amap_node n where n.person_id not in (select b from n2) and n.person_id not in (select b from amap_e where a = p_a) and n.person_id <> p_a and n.person_id <> all(v_h)
      and exists (select 1 from amap_e e where e.a = n.person_id and e.mj) order by random() limit 1;
  end if;
  if v_b is null or v_b = p_a or v_b = any(v_h) or not exists (select 1 from amap_node where person_id = v_b) then return null; end if;
  v_mb := exists (select 1 from amap_e where a = v_b and mj);
  if exists (select 1 from amap_e where a = p_a and b = v_b) then p := array[p_a, v_b]; end if;
  if p is null then
    select array[p_a, x.b, v_b] into p from amap_e x join amap_e y on y.a = v_b and y.b = x.b and (y.mj or not v_mb) where x.a = p_a and (x.mj or not v_ma) and x.b <> all(v_h) order by 1 / (x.s + .02) + 1 / (y.s + .02) limit 1;
  end if;
  if p is null then
    select array[p_a, x.b, y.b, v_b] into p from amap_e x join amap_e m on m.a = x.b and m.mj join amap_e y on y.a = v_b and y.b = m.b and (y.mj or not v_mb) where x.a = p_a and (x.mj or not v_ma) and x.b <> all(v_h) and y.b <> all(v_h) order by 1 / (x.s + .02) + 1 / (m.s + .02) + 1 / (y.s + .02) limit 1;
  end if;
  if p is null then
    with l as materialized (select distinct on (m.b) m.b k, x.b v, 1 / (x.s + .02) + 1 / (m.s + .02) c from amap_e x join amap_e m on m.a = x.b and m.mj where x.a = p_a and (x.mj or not v_ma) and x.b <> all(v_h) and m.b <> all(v_h) order by m.b, 3),
    r as materialized (select distinct on (m.b) m.b k, x.b v, 1 / (x.s + .02) + 1 / (m.s + .02) c from amap_e x join amap_e m on m.a = x.b and m.mj where x.a = v_b and (x.mj or not v_mb) and x.b <> all(v_h) and m.b <> all(v_h) order by m.b, 3),
    z as (select array[p_a, l.v, l.k, r.v, v_b] q, l.c + r.c c from l join r using (k)
      union all (select array[p_a, l.v, l.k, r.k, r.v, v_b], 1000 + l.c + r.c + 1 / (e.s + .02) from l join amap_e e on e.a = l.k and e.mj join r on r.k = e.b order by 2 limit 1))
    select q into p from z order by c limit 1;
  end if;
  return jsonb_build_object('n', (select jsonb_agg(jsonb_build_array(n.person_id, n.name, n.photo) order by o) from unnest(coalesce(p, array[p_a, v_b])) with ordinality u(e, o) join amap_node n on n.person_id = u.e),
    'w', case when p is not null then (select jsonb_agg(jsonb_build_object('t', k.title, 'y', k.year, 'm', k.media, 'id', k.tmdb_id) order by i) from generate_series(1, cardinality(p) - 1) i join amap_tie t on t.a = least(p[i], p[i + 1]) and t.b = greatest(p[i], p[i + 1]) join work k on k.id = t.w) end);
end $$;

revoke execute on function public._amap_hid(), public.amap_net(bigint), public.amap_path(bigint, bigint) from public, anon, authenticated;
grant execute on function public.amap_net(bigint), public.amap_path(bigint, bigint) to anon, authenticated;

-- 칸 지도는 더 쓰지 않음: 읽기를 닫고 자리 계산을 멈춤(표와 함수는 새 화면이 확정된 뒤 정리)
revoke execute on function public.amap_view(bigint, int, int) from public, anon, authenticated;
select cron.alter_job(jobid, active := false) from cron.job where jobname = 'dc-amap-kick';
-- w, mj 칸을 채움
select public.amap_build();
