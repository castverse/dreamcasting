-- 455 되돌리기: 지도를 다시 한국 배우만으로. 화면은 src/live_adex.js ADEX_ON=false를 먼저 배포할 것
drop function if exists public.amap_letter(bigint, text, int, int);
drop function if exists public.amap_day();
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
  if v_n < 1000 then raise exception 'amap_build: 배우 수가 너무 적음 %', v_n; end if;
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
-- 줄어든 배우 수를 막는 검사(이전의 70%)를 뺀 채로 한 번 다시 계산하고, 그다음 435의 정의(검사 포함)를 다시 넣음
select public.amap_build();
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
