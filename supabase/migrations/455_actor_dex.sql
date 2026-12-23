-- 배우 지도를 모든 권역 배우로 넓히고(amap_build), 아카이브 배우 칸용 글자 모임(amap_letter)과 오늘의 시작 배우(amap_day)를 더함. 12/23 David 시안 46번 A안
-- 관객 평가의 줄 세우기는 한국 작품과 그 밖을 나눠서 함(투표 수가 많은 할리우드 작품 때문에 한국 배우끼리의 선이 흐려지지 않게)
create or replace function public.amap_build() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_ids bigint[]; v_n int; v_e int;
begin
  create temp table _ac on commit drop as
    select p.id, p.name, p.gender g, p.died is not null dead, coalesce(m.photo, _arc_face(p.id)) photo
    from people p join arc_ppl_x x on x.person_id = p.id
    left join lateral (select a.photo from actor_meta a where a.name = p.name and (a.tmdb_id is null or a.tmdb_id = p.tmdb_id) and a.photo <> '' limit 1) m on true
    where p.merged_into is null and not coalesce(p.blocked, false)
      and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
      and not exists (select 1 from likeness_optout l where l.name = p.name);
  delete from _ac where photo is null;
  select array_agg(id) into v_ids from _ac;
  create temp table _w on commit drop as select * from _amap_works(v_ids);
  analyze _w;  -- 통계가 없거나 not in을 쓰면 줄마다 _w를 처음부터 읽어 1분이 넘음
  delete from _w where person_id in (select person_id from _w group by 1 having count(*) < 3);
  delete from _ac where not exists (select 1 from _w where _w.person_id = _ac.id);
  analyze _w; analyze _ac;
  -- 작품 평가: 평가 수 x (평점 - 5)의 백분위. 평가가 없으면 0.15
  create temp table _k on commit drop as
    with v as (select x->>'type' ty, (x->>'id')::bigint tid, max((x->>'votes')::numeric) v, max((x->>'rating')::numeric) r
        from people p cross join lateral jsonb_array_elements(p.profile->'works') x
        where p.id in (select id from _ac) and jsonb_typeof(p.profile->'works') = 'array' and x->>'id' ~ '^\d+$' and coalesce(x->>'votes', '') ~ '^\d+$' and coalesce(x->>'rating', '') ~ '^[\d.]+$' group by 1, 2)
    select w.id, w.orig_lang, max(v.v * greatest(v.r - 5, .1)) q from v join work w on w.tmdb_id = v.tid and w.media = case when v.ty = '영화' then 'movie' else 'tv' end where v.v > 0 group by 1, 2;
  analyze _k;
  create temp table _pf on commit drop as
    select id, percent_rank() over (partition by coalesce(orig_lang, 'ko') = 'ko' order by q) pf from _k where id in (select work_id from _w);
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
  delete from amap_node n where not exists (select 1 from _ac where _ac.id = n.person_id);
  insert into amap_node(person_id, name, photo, died, built_at) select id, name, photo, dead, now() from _ac
    on conflict (person_id) do update set name = excluded.name, photo = excluded.photo, died = excluded.died, built_at = excluded.built_at;
  select count(*) into v_n from amap_node;
  delete from actor_map where center not in (select person_id from amap_node);
  return jsonb_build_object('n', v_n, 'e', v_e);
end $$;

-- 가운데 배우 기준으로 한 글자의 배우들: 1 바로 함께한 배우, 2 한 사람 건너(둘 다 주요 배역인 작품), 3 더 먼 배우, 4 아직 선이 없는 배우. 점수는 보내지 않음
create or replace function public.amap_letter(p_center bigint, p_ini text, p_off int default 0, p_lim int default 22) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_h bigint[]; v jsonb;
begin
  perform api_quota_hit('amap_letter', 600, 1500);
  if p_ini !~ '^[ㄱ-ㅎA-Z]$' then return null; end if;
  v_h := _amap_hid();
  if p_center = any(v_h) or not exists (select 1 from amap_node where person_id = p_center) then return null; end if;
  with p as materialized (select x.person_id id, p.name, x.sn, x.en from arc_ppl_x x join people p on p.id = x.person_id
      where x.ini = p_ini and x.person_id <> p_center and p.merged_into is null and not coalesce(p.blocked, false)
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden') and not exists (select 1 from likeness_optout l where l.name = p.name)),
  n1 as materialized (select b, s, mj from amap_e where a = p_center and b <> all(v_h)),
  n2 as materialized (select e.b, min(1 / (n1.s + .02) + 1 / (e.s + .02)) c from n1 join amap_e e on e.a = n1.b and e.mj where n1.mj or not exists (select 1 from n1 z where z.mj) group by 1),
  k as (select p.*, n.photo, case when n1.b is not null then 1 when n2.b is not null then 2 when n.person_id is not null and exists (select 1 from amap_e e where e.a = n.person_id) then 3 else 4 end d, n1.s, n2.c
    from p left join amap_node n on n.person_id = p.id left join n1 on n1.b = p.id left join n2 on n2.b = p.id),
  -- 순서는 이미 화면에 보이는 선 굵기 3단계와 이름까지만. 점수 순서는 보내지 않고, 뒤쪽(67번째부터)은 단계도 알리지 않음
  z as (select *, row_number() over (order by d, case when s >= .42 then 1 when s >= .28 then 2 else 3 end, case when c is null then 0 else g end, sn collate "C", id) o from (select *, ntile(3) over (partition by d order by c) g from k) kk)
  select jsonb_build_object('n', (select count(*) from k), 'n1', (select count(*) from k where d = 1), 'n2', (select count(*) from k where d = 2),
    'c', (select jsonb_build_array(person_id, name, photo) from amap_node where person_id = p_center),
    'items', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', id, 'n', name, 'p', coalesce(photo, _arc_face(id)), 'en', en, 'd', case when o > 66 and d < 4 then 3 else d end)) order by o)
      from (select * from z order by o limit least(greatest(p_lim, 1), 22) offset greatest(p_off, 0)) q), '[]')) into v;
  return v;
end $$;
revoke all on function public.amap_letter(bigint, text, int, int) from public;
grant execute on function public.amap_letter(bigint, text, int, int) to anon, authenticated, service_role;

-- 최애도, 본 배우도 없는 사람의 첫 지도: 열린 배역의 후보인 한국 배우 중 한국 날짜마다 한 명
create or replace function public.amap_day() returns bigint
language plpgsql security definer set search_path to 'public' as $$
declare v_h bigint[] := _amap_hid(); v bigint;
begin
  perform api_quota_hit('amap_day', 100, 1500);
  select n.person_id into v from amap_node n join people p on p.id = n.person_id
  where p.region = 'kr' and not n.died and n.person_id <> all(v_h)
    and n.person_id in (select c.person_id from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id where c.kind = 'actor' and coalesce(c.in_set, true) and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()))
    and exists (select 1 from amap_e e where e.a = n.person_id and e.mj offset 11)
  order by md5(n.person_id || ((now() at time zone 'Asia/Seoul')::date)::text) limit 1;
  return v;
end $$;
revoke all on function public.amap_day() from public;
grant execute on function public.amap_day() to anon, authenticated, service_role;
