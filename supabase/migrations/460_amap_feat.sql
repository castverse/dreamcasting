-- 배우 지도 가까움에 흥행과 수상을 더함(12/23 David). 함께한 작품 40, 주연 짝 20, 작품 성과 40(관객 평가 15, 흥행 15, 수상 10)
-- 예전(455): 함께한 작품 45, 주연 짝 25, 관객 평가 30. 원천은 459의 work_feat, work_award, kobis_peak와 kobis_box, nf_top10, award_news
-- 수상은 "두 배우가 함께한 그 작품"이 받은 상만. 다른 작품으로 받은 상이 두 배우를 가깝게 하지는 않음
create or replace function public.amap_build() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_ids bigint[]; v_n int; v_e int; v_hi float8; v_mid float8; v_max float8;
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
  -- 작품 성과 = 관객 평가 15 + 흥행 15 + 수상 10 (12/23 David "흥행 성과나 수상 실적도 반영")
  -- 평가: 평가 수 x (평점 - 5)의 백분위. 한국 작품과 그 밖을 나눔. TMDB 상세(work_feat)가 먼저, 없으면 배우 필모에 적힌 값
  create temp table _k on commit drop as
    with v as (select x->>'type' ty, (x->>'id')::bigint tid, max((x->>'votes')::numeric) v, max((x->>'rating')::numeric) r
        from people p cross join lateral jsonb_array_elements(p.profile->'works') x
        where p.id in (select id from _ac) and jsonb_typeof(p.profile->'works') = 'array' and x->>'id' ~ '^\d+$' and coalesce(x->>'votes', '') ~ '^\d+$' and coalesce(x->>'rating', '') ~ '^[\d.]+$' group by 1, 2),
    p as (select w.id, max(v.v) v, max(v.r) r from v join work w on w.tmdb_id = v.tid and w.media = case when v.ty = '영화' then 'movie' else 'tv' end group by 1)
    select w.id, w.media, w.year, coalesce(w.orig_lang, 'ko') = 'ko' ko, coalesce(w.orig_lang, 'ko') ol, w.title, f.en, f.revenue, coalesce(f.votes, p.v, 0)::numeric v, coalesce(f.rating, p.r, 0)::numeric r
    from (select distinct work_id from _w) z join work w on w.id = z.work_id left join work_feat f on f.work_id = w.id left join p on p.id = w.id;
  create index on _k(id); analyze _k;
  -- 흥행: 한국 영화는 누적 관객(영화진흥위원회), 외국 영화는 극장 매출(TMDB), 같은 10년 안에서 줄 세움. 넷플릭스 톱10에 오른 작품은 머문 기간과 순위(2021-07부터). 기록이 없으면 비워 둠(아래에서 관객 평가가 대신함)
  create temp table _h on commit drop as
    with kb as (select movie_cd, max(nm) nm, min(open_dt) od, max(a) a from (select movie_cd, nm, open_dt, audi a from kobis_peak union all select b.movie_cd, b.nm, m.open_dt, b.audi_acc from kobis_box b left join kobis_movie m on m.movie_cd = b.movie_cd) q group by 1),
    ko as (select distinct on (kb.movie_cd) k.id, kb.a from kb join _k k on k.media = 'movie' and k.ko and k.year >= 2004 and cs_norm(k.title) = cs_norm(kb.nm) and abs(k.year - extract(year from kb.od)) <= 1 where kb.a > 0 order by kb.movie_cd, k.v desc, k.id),
    bx as (select id, max(a)::numeric a, true aud from ko group by 1 union all select id, revenue, false from _k where media = 'movie' and not ko and revenue >= 100000),
    b2 as (select bx.id, .25 + .75 * percent_rank() over (partition by aud, coalesce(k.year, 0) / 10 order by a) h from bx join _k k on k.id = bx.id),
    nf as (select lower(regexp_replace(title, '[^[:alnum:]]', '', 'g')) t, case when category ilike 'Films%' then 'movie' else 'tv' end m, sum(11 - rank) p, extract(year from min(week)) y, bool_or(category ~ '\(English') e, bool_or(category ~ 'Non-English') x from nf_top10 where scope in ('KR', 'global') group by 1, 2),
    n1 as (select distinct on (nf.t, nf.m) k.id, k.media, nf.p from nf join _k k on k.media = nf.m and lower(regexp_replace(k.en, '[^[:alnum:]]', '', 'g')) = nf.t and k.year between case when nf.m = 'movie' then nf.y - 3 else 1950 end and nf.y and (not nf.e or nf.x or k.ol = 'en') and (not nf.x or nf.e or k.ol <> 'en') where nf.t <> '' order by nf.t, nf.m, k.year >= nf.y - 3 desc, k.v desc, k.id),
    n2 as (select id, .4 + .6 * percent_rank() over (partition by media order by max(p)) h from n1 group by id, media)
    select id, max(h) h from (select * from b2 union all select * from n2) q group by 1;
  -- 수상: 작품이 받은 상과 배우가 그 작품으로 받은 상. 같은 상은 한 번만. 큰 시상식과 작품, 연기 상을 더 크게. 후보 지명은 세지 않음
  create temp table _g on commit drop as
    with a as (select work_id id, qid, max(label) l from work_award group by 1, 2
        union all select k.id, 'n' || n.id, n.award from award_news n join people p on p.name = n.name join _w on _w.person_id = p.id join _k k on k.id = _w.work_id and cs_norm(k.title) = cs_norm(n.work) and abs(k.year - n.year) <= 1 where n.ok and n.work <> '' and not exists (select 1 from work_award z where z.work_id = k.id and cs_norm(z.label) = cs_norm(n.award))),
    s as (select id, sum(case when l ~* '아카데미|academy award|골든 ?글로브|golden globe|에미상|emmy|bafta|(^|[^가-힣])칸 |cannes|황금종려|palme|베를린|황금곰|은곰|golden bear|silver bear|베네치아|베니스|황금사자|golden lion|volpi|볼피|청룡|blue dragon|백상|baeksang|대종상|grand bell|부일|buil|배우 ?조합|screen actors guild|금마|golden horse|금상장|hong kong film award|세자르|césar|연기대상|drama awards' then 1 else .35 end
        * case when regexp_replace(l, '백상예술대상|영화대상', '', 'g') ~* '작품상|대상|best (picture|film|drama|comedy)|outstanding .*series|주연|조연|연기|배우|남우|여우|act(or|ress)|performance|\mcast\M|palme|황금|golden (lion|bear)|grand p' then 1 else .5 end) p from a where l !~* 'raspberry|라즈베리|worst|최악|stinkers' group by 1)
    select s.id, .5 + .5 * percent_rank() over (partition by k.ko order by s.p) g from s join _k k on k.id = s.id;
  analyze _h; analyze _g;
  create temp table _pf on commit drop as
    select k.id, (.15 * r.pf + .15 * coalesce(h.h, r.pf) + .10 * coalesce(g.g, 0)) / .40 pf
    from _k k join (select id, case when v > 0 then percent_rank() over (partition by ko, v > 0 order by v * greatest(r - 5, .1)) else .15 end pf from _k) r on r.id = k.id left join _h h on h.id = k.id left join _g g on g.id = k.id;
  create temp table _c on commit drop as
    select z.work_id, z.person_id, z.o, case when z.o is null then .22 when z.o <= 1 then 1 when z.o <= 3 then .75 when z.o <= 6 then .5 when z.o <= 10 then .28 else .12 end bl
    from (select *, row_number() over (partition by work_id order by o nulls last, person_id) rn from _w) z where rn <= 40;
  create index on _c(work_id); analyze _c; analyze _pf; analyze _ac;
  -- 원천이 비거나 크게 줄면 지난 지도를 그대로 둠
  select count(*) into v_n from _ac;
  if v_n < 1000 or v_n < .7 * (select count(*) from amap_node) then raise exception 'amap_build: 배우 수가 너무 적음 %', v_n; end if;
  -- 흥행과 수상을 덜 모았으면 지난 지도를 그대로 둠(반만 모은 채 계산하면 선이 치우침)
  if (select count(tm_at) < .9 * count(*) or count(aw_at) < .8 * count(*) or count(*) < 10000 from work_feat) or (select count(*) from kobis_peak) < 2000 then raise exception 'amap_build: 작품 성과 자료가 덜 모임'; end if;
  create temp table _t on commit drop as
    select a, b, (.40 * t / (t + 1) + .20 * c / (c + .8) + .40 * p / (p + .7))::real s, w, mj from (
      select x.person_id a, y.person_id b,
        (array_agg(x.work_id order by x.bl * y.bl * r.rec * (.3 + r.pf) desc))[1] w, coalesce(bool_or(greatest(x.o, y.o) <= 6 and x.o is not null and y.o is not null), false) mj,
        sum(x.bl * y.bl * r.rec) t, sum(x.bl * y.bl * r.rec * r.pf) p,
        sum(case when x.o <= 2 and y.o <= 2 then case when x.o <= 1 and y.o <= 1 then 1 else .5 end * case when r.rom and ax.g <> ay.g then 1 else .6 end * (.4 + .6 * r.pf) else 0 end) c
      from _c x join _c y on y.work_id = x.work_id and y.person_id > x.person_id
      join _ac ax on ax.id = x.person_id join _ac ay on ay.id = y.person_id
      join (select w.id, '로맨스' = any(w.genres) rom, case when w.year is null then .7 else .6 + .4 * greatest(0, least(1, (w.year - 2000) / 26.0)) end rec, coalesce(f.pf, .15) pf
            from work w left join _pf f on f.id = w.id) r on r.id = x.work_id
      group by 1, 2) z;
  -- 비율을 바꿔도 굵은 선(.42)과 중간 선(.28)의 몫이 그대로이게 값을 다시 맞춤(순서는 그대로). 굵은 선 1.45%, 중간 선까지 6.5%
  select percentile_cont(.9855) within group (order by s), percentile_cont(.935) within group (order by s), max(s) into v_hi, v_mid, v_max from _t;
  if not (v_mid > 0 and v_hi > v_mid and v_max > v_hi) then raise exception 'amap_build: 선 굵기를 나눌 수 없음'; end if;
  delete from amap_tie where true;
  insert into amap_tie(a, b, s, w, mj) select a, b, (case when s >= v_hi then .42 + .45 * (s - v_hi) / (v_max - v_hi) when s >= v_mid then .28 + .14 * (s - v_mid) / (v_hi - v_mid) else .28 * s / v_mid end)::real, w, mj from _t;
  get diagnostics v_e = row_count;
  delete from amap_node n where not exists (select 1 from _ac where _ac.id = n.person_id);
  insert into amap_node(person_id, name, photo, died, built_at) select id, name, photo, dead, now() from _ac
    on conflict (person_id) do update set name = excluded.name, photo = excluded.photo, died = excluded.died, built_at = excluded.built_at;
  select count(*) into v_n from amap_node;
  delete from actor_map where center not in (select person_id from amap_node);
  return jsonb_build_object('n', v_n, 'e', v_e);
end $$;

-- 한국 시상식: Wikidata에는 한국 작품의 수상이 거의 없어(12/23 77편) 한국어 위키백과의 수상 목록 표에서 작품과 부문만 읽음(CC BY-SA, 사실만 쓰고 글은 옮기지 않음)
create table if not exists public.feat_page(title text primary key, award text not null, q text not null, rid bigint, txt text, at timestamptz);
alter table public.feat_page enable row level security; revoke all on public.feat_page from anon, authenticated;
insert into public.feat_page(title, award, q) values
  ('백상예술대상 수상 목록', '백상예술대상', '%EB%B0%B1%EC%83%81%EC%98%88%EC%88%A0%EB%8C%80%EC%83%81%20%EC%88%98%EC%83%81%20%EB%AA%A9%EB%A1%9D'),
  ('대종상의 수상작 목록', '대종상', '%EB%8C%80%EC%A2%85%EC%83%81%EC%9D%98%20%EC%88%98%EC%83%81%EC%9E%91%20%EB%AA%A9%EB%A1%9D'),
  ('청룡영화상의 수상 목록 (1990년대)', '청룡영화상', '%EC%B2%AD%EB%A3%A1%EC%98%81%ED%99%94%EC%83%81%EC%9D%98%20%EC%88%98%EC%83%81%20%EB%AA%A9%EB%A1%9D%20%281990%EB%85%84%EB%8C%80%29'),
  ('청룡영화상의 수상 목록 (2000년대)', '청룡영화상', '%EC%B2%AD%EB%A3%A1%EC%98%81%ED%99%94%EC%83%81%EC%9D%98%20%EC%88%98%EC%83%81%20%EB%AA%A9%EB%A1%9D%20%282000%EB%85%84%EB%8C%80%29'),
  ('청룡영화상의 수상 목록 (2010년대)', '청룡영화상', '%EC%B2%AD%EB%A3%A1%EC%98%81%ED%99%94%EC%83%81%EC%9D%98%20%EC%88%98%EC%83%81%20%EB%AA%A9%EB%A1%9D%20%282010%EB%85%84%EB%8C%80%29'),
  ('청룡영화상의 수상 목록 (2020년대)', '청룡영화상', '%EC%B2%AD%EB%A3%A1%EC%98%81%ED%99%94%EC%83%81%EC%9D%98%20%EC%88%98%EC%83%81%20%EB%AA%A9%EB%A1%9D%20%282020%EB%85%84%EB%8C%80%29'),
  ('부일영화상', '부일영화상', '%EB%B6%80%EC%9D%BC%EC%98%81%ED%99%94%EC%83%81') on conflict (title) do nothing;
create or replace function public.feat_page_get() returns int language sql security definer set search_path to 'public' as $$
  with r as (update feat_page set rid = net.http_get('https://ko.wikipedia.org/w/index.php?action=raw&title=' || q, headers := '{"User-Agent":"castverse/1.0 (https://castverse.app/)"}'::jsonb, timeout_milliseconds := 30000) where true returning 1) select count(*)::int from r $$;
create or replace function public.feat_page_put() returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  update feat_page k set txt = r.content, at = now() from net._http_response r where r.id = k.rid and r.status_code = 200 and length(r.content) > 3000;
  insert into work_award(work_id, qid, year, person_id, label)
  with l as (select f.title pg, f.award, x.l, x.o from feat_page f cross join lateral regexp_split_to_table(f.txt, E'\n') with ordinality x(l, o)),
  g as (select *, substring(l from '((?:19|20)\d\d)년\)? *(?:제\d+회|=+)') y0, case when l ~ '^; *(TV|텔레비전|방송)' then 'tv' when l ~ '^; *영화' then 'movie' when l ~ '^;' then 'x' end s0 from l),
  h as (select *, count(y0) over (partition by pg order by o) gy, count(s0) over (partition by pg order by o) gs from g),
  k as (select *, max(y0) over (partition by pg, gy)::int y, coalesce(max(s0) over (partition by pg, gs), 'movie') s from h),
  c as (select award, y, s, trim(regexp_replace(split_part(substr(l, 2), '||', 1), '<[^>]*>|\[\[|\]\]', '', 'g')) cat, l from k where y is not null and s <> 'x' and l ~ '^\|[^-}}+]' and l ~ '\|\|'),
  t as (select c.*, regexp_replace(regexp_replace(m[1], '\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', '\1', 'g'), ' *\([^)]*(영화|드라마)\)$', '') t from c cross join lateral regexp_matches(case when l ~ '《' then l else regexp_replace(l, '^.*\|\|\s*(.*)$', '《\1》') end, '《([^》]+)》', 'g') m
    where cat ~ '상' and cat !~ '인기|외국|단편|예능|교양|다큐|코미디|공로|가수|주제가|관객|흥행|문화|비\(')
  select distinct on (w.id, t.award || t.cat, t.y) w.id, 'K' || md5(t.award || t.cat), t.y, 0, t.award || ' ' || t.cat from t join work w on cs_norm(w.title) = cs_norm(t.t) and w.media = t.s and w.orig_lang = 'ko' and w.year between t.y - 2 and t.y where cs_norm(t.t) <> ''
    order by w.id, t.award || t.cat, t.y
  on conflict (work_id, qid, year, person_id) do update set label = excluded.label;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.feat_page_get(), public.feat_page_put() from public, anon, authenticated;

-- 자료 새로 받기: 화요일 지도 계산(10:52 UTC) 전 두 시간, 6분마다 한 조각. 할 일이 없으면 바깥을 부르지 않음
create or replace function public.feats_kick(p_i int) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare v text := (array['tmdb', 'award', 'person', 'box'])[p_i % 4 + 1];
begin
  if p_i = 0 then perform feat_seed(); perform feat_page_get(); end if;
  if p_i = 15 then perform feat_page_put(); end if;
  if v = 'box' then if jsonb_array_length(feat_box_next(1)) = 0 then return null; end if;
  elsif jsonb_array_length(feat_todo(v, 1)) = 0 then return null; end if;
  return _cron_call('feats', jsonb_build_object('do', v));
end $$;
revoke all on function public.feats_kick(int) from public, anon, authenticated;
select cron.schedule('dc-feats', '*/6 8-9 * * 2', $$select public.feats_kick((extract(hour from now() at time zone 'UTC')::int - 8) * 10 + extract(minute from now())::int / 6)$$);
