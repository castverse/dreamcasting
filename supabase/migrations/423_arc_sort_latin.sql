-- 배우 도감 이름순 B안(12/22 PT David): ㄱ~ㅎ에는 한국 배우만, 외국 배우(일본, 중화권 포함)는 영문 이름으로 A부터 Z까지. 보이는 이름과 자리가 늘 같게. 규칙은 docs/rules/2026-12-22-actor-sort.md
set lock_timeout = '5s';

create table if not exists public.arc_en_name(person_id bigint primary key references public.people(id) on delete cascade, en text not null, key text, src text not null, at timestamptz not null default now());
alter table public.arc_en_name enable row level security;
revoke all on public.arc_en_name from anon, authenticated;
comment on table public.arc_en_name is '배우 도감의 외국 배우 영문 이름(people.name_en이 비었거나 틀린 사람만). key는 숫자로 시작하는 이름의 읽는 법. src wikidata 또는 hand(사람이 넣음. 나라가 비어 있어도 외국 배우로 봄)';
alter table public.arc_ppl_x add column if not exists en text, add column if not exists ko text;

-- 로마자로만 된 첫 이름
create or replace function public._arc_en(a text, b text, c text) returns text language sql immutable set search_path to 'public' as $$
  select btrim(x) from unnest(array[a, b, regexp_replace(c, '\s*\([^()]*\)$', '')]) with ordinality u(x, o) where x ~ '[A-Za-z]' and x !~ '[가-힣ぁ-ヿ一-龥㐀-䶿Ͱ-Ͽ]' order by o limit 1 $$;
-- 정렬 글자: 악센트를 떼고 소문자로(Élodie는 e)
create or replace function public._arc_key(n text) returns text language sql immutable set search_path to 'public' as $$
  select translate(lower(regexp_replace(normalize(n, nfd), '[\u0300-\u036f]', '', 'g')), 'øłđðıæœß', 'olddiaos') $$;

insert into arc_en_name(person_id, en, key, src) select v.id, v.en, v.key, v.src from (values
(6634, 'Alexander Skarsgård', null, 'wikidata'),
(8442, 'Amélie Hoeferle', null, 'wikidata'),
(7799, 'Andreas Voutsinas', null, 'wikidata'),
(6559, 'Bill Skarsgård', null, 'wikidata'),
(6922, 'Çağatay Ulusoy', null, 'wikidata'),
(8370, 'Caitríona Balfe', null, 'wikidata'),
(8680, 'Camryn Grimes', null, 'wikidata'),
(8608, 'Chang Yuan', null, 'wikidata'),
(8395, 'Chishu Ryu', null, 'wikidata'),
(474, 'Chloë Grace Moretz', null, 'wikidata'),
(8391, 'Chloë Sevigny', null, 'wikidata'),
(1147, 'Ciarán Hinds', null, 'wikidata'),
(8662, 'Dai Yunfan', null, 'wikidata'),
(7544, 'Daniel Brühl', null, 'wikidata'),
(6447, 'Édgar Ramírez', null, 'wikidata'),
(1096, 'Eiza González', null, 'wikidata'),
(7492, 'Elisabeth Röhm', null, 'wikidata'),
(8205, 'Élodie Yung', null, 'wikidata'),
(6904, 'Ester Expósito', null, 'wikidata'),
(7528, 'Gérard Depardieu', null, 'wikidata'),
(8317, 'Gustaf Skarsgård', null, 'wikidata'),
(9139, 'Hana Kino', null, 'wikidata'),
(8544, 'Héctor Elizondo', null, 'wikidata'),
(6849, 'Ivana Miličević', null, 'wikidata'),
(8675, 'Jan-Michael Vincent', null, 'wikidata'),
(7940, 'Ko Nishimura', null, 'wikidata'),
(7101, 'Mädchen Amick', null, 'wikidata'),
(8179, 'Masato Ibu', null, 'wikidata'),
(9129, 'Masaya Kato', null, 'wikidata'),
(8460, 'Mélanie Laurent', null, 'wikidata'),
(8840, 'Mina Fujii', null, 'wikidata'),
(6569, 'Penélope Cruz', null, 'wikidata'),
(6402, 'Rade Šerbedžija', null, 'wikidata'),
(7211, 'Ramón Rodríguez', null, 'wikidata'),
(6803, 'Sandra Hüller', null, 'wikidata'),
(7526, 'Sofía Vergara', null, 'wikidata'),
(6894, 'Stellan Skarsgård', null, 'wikidata'),
(8389, 'Taro Suwa', null, 'wikidata'),
(6594, 'Téa Leoni', null, 'wikidata'),
(103, 'Timothée Chalamet', null, 'wikidata'),
(3827, 'Toshiro Mifune', null, 'wikidata'),
(7859, 'Tuba Büyüküstün', null, 'wikidata'),
(6494, 'Yosuke Asari', null, 'wikidata'),
(9169, 'Yuko Nakamura', null, 'wikidata'),
(7590, 'Željko Ivanek', null, 'wikidata'),
(6798, 'Zoë Kravitz', null, 'wikidata'),
(1113, 'Zoe Saldaña', null, 'wikidata'),
(3845, 'Luis Guzmán', null, 'hand'),
(9869, 'Yuki Furukawa', null, 'hand'),
(6818, 'Léa Seydoux', null, 'hand'),
(7120, 'Michael Peña', null, 'hand'),
(1062, 'J.K. Simmons', null, 'hand'),
(3811, 'Meghan Markle', null, 'hand'),
(8827, 'Isabelle Huppert', null, 'hand'),
(9131, 'Petchtai Wongkamlao', null, 'hand'),
(9492, 'Joseph Lee', null, 'hand'),
(3943, 'Carson Allen', null, 'hand'),
(6127, '50 Cent', 'fifty cent', 'hand'),
(4021, '9m88', 'nine m eighty-eight', 'hand')
) v(id, en, key, src) join people p on p.id = v.id on conflict (person_id) do nothing;

-- 황정리는 한국 배우(일본 출생)
insert into people_region_fix(person_id, old_region, new_region) select id, region, 'kr' from people where id = 3936 and name = '황정리' and region = 'intl' on conflict do nothing;
update people set region = 'kr' where id = 3936 and name = '황정리' and region = 'intl';

drop function if exists public._arc_ppl_x_calc();
create or replace function public._arc_ppl_x_calc() returns table(person_id bigint, ini text, sn text, ly int, lt text, gen jsonb, ax real[], nw int, en text, ko text) language sql stable security definer set search_path to 'public' as $$
  with p as materialized (select p.id, p.tmdb_id, p.name, p.region, _arc_en(o.en, p.name_en, p.name) en, o.key, o.src, coalesce(s.ko, case when p.name ~ '[가-힣]' then p.name end) ko
      from people p left join arc_sort_name s on s.person_id = p.id left join arc_en_name o on o.person_id = p.id
      where p.merged_into is null and p.tmdb_id is not null and exists (select 1 from ip_cast c where c.tmdb_person = p.tmdb_id and c.profile is not null)),
  c as materialized (select distinct p.id, w.key, w.title, w.year, w.genres, w.pop, w.lang from p join ip_cast c on c.tmdb_person = p.tmdb_id join ip_work w on w.key = c.key where not _arc_skip(w.genres)),
  l as (select distinct on (id) id, year, title from c where year <= extract(year from now())::int order by id, year desc, pop desc nulls last, key),
  g as (select id, jsonb_object_agg(g, round(n / t, 3)) gen from (select c.id, x.g, count(*)::numeric n, sum(count(*)) over (partition by c.id) t from c cross join lateral unnest(c.genres) x(g) group by 1, 2) z group by 1),
  f as (select f.person_id id, array[avg(case substr(code,1,1) when 'W' then 1 else -1 end), avg(case substr(code,2,1) when 'L' then 1 else -1 end), avg(case substr(code,3,1) when 'M' then 1 else -1 end), avg(case substr(code,4,1) when 'G' then 1 else -1 end)]::real[] ax
      from film_type f where f.code is not null group by 1 having count(*) >= 3),
  n as (select id, count(*)::int nw, count(*) filter (where lang = 'ko')::int kn from c group by 1),
  -- 한국 배우: 나라가 한국. 나라를 아직 확인하지 못했으면 출연작 절반 넘게 한국 작품. 한글 이름이 없으면 영문 자리로
  k as (select p.*, coalesce(n.nw, 0) nw, (p.name ~ '^[가-힣]' and o_ok and (coalesce(p.region, '') = 'kr' or (p.region is null and coalesce(n.kn, 0) * 2 > coalesce(n.nw, 0)))) kr from (select *, src is distinct from 'hand' o_ok from p) p left join n using (id)),
  q as (select k.*, case when kr then name when en is not null then coalesce(key, _arc_key(en)) else '~' || coalesce(ko, name) end sn from k)
  select q.id, case when kr then _arc_ini(q.name) when q.sn ~ '^[a-z]' then upper(left(q.sn, 1)) else 'Z' end, q.sn, l.year, l.title, coalesce(g.gen, '{}'), f.ax, q.nw,
    case when not kr then coalesce(q.en, q.ko, q.name) end, case when not kr then nullif(q.ko, coalesce(q.en, q.ko, q.name)) end
  from q left join l using (id) left join g using (id) left join f using (id) $$;

create or replace function public._arc_meta_calc() returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with w as (select year, lang from ip_work where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)),
  p as (select x.ini i from arc_ppl_x x join people p on p.id = x.person_id where p.merged_into is null and not coalesce(p.blocked, false)
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')),
  r as (select rtype from _arc_role_v)
  select jsonb_build_object('works', (select count(*) from w), 'people', (select count(*) from p), 'roles', (select count(*) from r),
    'years', (select jsonb_agg(jsonb_build_array(year, n) order by year) from (select year, count(*) n from w group by 1) a),
    'inis', (select jsonb_object_agg(i, n) from (select i, count(*) n from p group by 1 union all select 'A-Z', count(*) from p where i ~ '^[A-Z]$') b),
    'types', (select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from r where rtype is not null group by 1) c)) $function$;

create or replace function public.arc_meta_refresh() returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  create temp table if not exists _apx on commit drop as select * from _arc_ppl_x_calc();
  insert into arc_ppl_x as x (person_id, ini, sn, ly, lt, gen, ax, nw, en, ko) select person_id, ini, sn, ly, lt, gen, ax, nw, en, ko from _apx on conflict (person_id) do update set ini = excluded.ini, sn = excluded.sn, ly = excluded.ly, lt = excluded.lt, gen = excluded.gen, ax = excluded.ax, nw = excluded.nw, en = excluded.en, ko = excluded.ko
    where (x.ini, x.sn, x.ly, x.lt, x.gen, x.ax, x.nw, x.en, x.ko) is distinct from (excluded.ini, excluded.sn, excluded.ly, excluded.lt, excluded.gen, excluded.ax, excluded.nw, excluded.en, excluded.ko);
  delete from arc_ppl_x x where not exists (select 1 from _apx a where a.person_id = x.person_id);
  drop table if exists _apx;
  insert into arc_cache(k, v, at) values ('meta', _arc_meta_calc(), now()) on conflict (k) do update set v = excluded.v, at = excluded.at;
end $function$;

create or replace function public.arc_people(p_ini text default null, p_sort text default 'name', p_lim int default 30, p_off int default 0,
  p_fav bigint[] default '{}', p_rids bigint[] default '{}', p_cids bigint[] default '{}') returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  with p as materialized (select x.person_id id, p.name, p.region, p.tmdb_id, x.sn, x.ini, x.ly, x.lt, x.gen, x.ax, x.nw, x.en, x.ko from arc_ppl_x x join people p on p.id = x.person_id
      where p.merged_into is null and not coalesce(p.blocked, false) and (coalesce(p_ini, '') = '' or x.ini = p_ini or (p_ini = 'A-Z' and x.ini ~ '^[A-Z]$'))
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')),
  on_ as (select p_sort = 'taste' t),
  fa as materialized (select distinct id from (select ff.person_id id from fan_follows ff, on_ where t and auth.uid() is not null and ff.user_id = auth.uid()
      union all select f.ref::bigint from user_fav f, on_ where t and auth.uid() is not null and f.user_id = auth.uid() and f.kind = 'a' and f.ref ~ '^\d{1,15}$'
      union all select u from unnest(p_fav[1:60]) u, on_ where t and auth.uid() is null) z),
  v as materialized (select rid, cid from (select v.role_id rid, v.candidate_id cid, v.created_at at from votes v, on_ where t and auth.uid() is not null and v.user_id = auth.uid()
      union all select a.role_id, a.candidate_id, a.created_at from votes_archive a, on_ where t and auth.uid() is not null and a.user_id = auth.uid()
      union all select r, c, now() from unnest(p_rids[1:200], p_cids[1:200]) u(r, c), on_ where t and auth.uid() is null) z order by at desc limit 200),
  vp as materialized (select distinct coalesce(c.person_id, case when v.cid < 0 then -v.cid end) id from v left join candidates c on c.id = v.cid and c.role_id = v.rid),
  sd as materialized (select id from fa union select id from vp where id is not null),
  -- 함께 나온 배우: 고른 배우가 주요 배역으로 나온 작품의 주요 배우
  wk as materialized (select distinct c.key, p.tmdb_id from sd join people p on p.id = sd.id join ip_cast c on c.tmdb_person = p.tmdb_id where c.ord <= 9),
  co as materialized (select c.tmdb_person tp, count(distinct c.key) n from (select distinct key from wk) w join ip_cast c on c.key = w.key and c.ord <= 9 group by 1),
  -- 취향: 고른 배우와 고른 판의 작품 장르, 네 축, 권역. 모든 배우의 평균에서 얼마나 기울었는지로 봄(드라마처럼 누구나 많은 장르가 앞서지 않게)
  gu as (select g, sum(s) / nullif(sum(sum(s)) over (), 0) s from (
      select e.key g, e.value::numeric s from sd join arc_ppl_x x on x.person_id = sd.id cross join lateral jsonb_each_text(x.gen) e
      union all select u.g, 1.0 / cardinality(w.genres) from v join roles r on r.id = v.rid join topics t on t.id = r.topic_id join ip_work w on w.key = topic_tmdb_key(t.work) cross join lateral unnest(w.genres) u(g) where not _arc_skip(w.genres)) z group by 1),
  gm as (select e.key g, sum(e.value::numeric) / (select count(*) from arc_ppl_x) s from arc_ppl_x x cross join lateral jsonb_each_text(x.gen) e where (select t from on_) group by 1),
  gd as materialized (select gm.g, coalesce(gu.s, 0) - gm.s d from gm left join gu using (g) where exists (select 1 from gu)),
  ut as materialized (select coalesce((select array[wc, ld, mp, ga]::real[] from user_taste, on_ where t and auth.uid() is not null and user_id = auth.uid() and wc is not null and ld is not null and mp is not null and ga is not null),
      (select array[avg(x.ax[1]), avg(x.ax[2]), avg(x.ax[3]), avg(x.ax[4])]::real[] from sd join arc_ppl_x x on x.person_id = sd.id where x.ax is not null)) a),
  rg as materialized (select p.region r, count(*)::numeric / sum(count(*)) over () s from sd join people p on p.id = sd.id where p.region is not null group by 1),
  k as (select p.*, case when not (select t from on_) or not exists (select 1 from sd) then 0 when p.id in (select id from fa) then 4 when p.id in (select id from vp) then 3 when co.n > 0 then 2 else 1 end tier, coalesce(co.n, 0) cn,
      case when (select t from on_) and exists (select 1 from sd) then coalesce((select sum(e.value::numeric * gd.d) from jsonb_each_text(p.gen) e join gd on gd.g = e.key), 0) * p.nw / (p.nw + 4.0) -- 출연작이 적으면 장르가 한쪽으로 쏠려 보이므로 줄임
        + coalesce((ut.a[1] * p.ax[1] + ut.a[2] * p.ax[2] + ut.a[3] * p.ax[3] + ut.a[4] * p.ax[4])::numeric, 0) * 0.05 + coalesce(rg.s, 0) * 0.15 else 0 end sc
      from p cross join ut left join co on co.tp = p.tmdb_id left join rg on rg.r = p.region),
  z as (select *, row_number() over (order by tier desc, least(cn, 3) desc, sc desc, case when p_sort = 'recent' then ly end desc nulls last, en is not null, sn collate "C", id) o from k order by o limit least(greatest(p_lim, 1), 60) offset greatest(p_off, 0))
  select jsonb_build_object('n', (select count(*) from p), 't', case when p_sort = 'taste' then exists (select 1 from sd) end, 'items', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', z.id, 'n', z.name, 'p', _arc_face(z.id),
      'en', z.en, 'ko', z.ko, 'w', case when p_sort = 'recent' then z.lt else w.title end, 'y', case when p_sort = 'recent' then z.ly end)) order by z.o)
    from z left join lateral (select w.title from ip_cast c join ip_work w on w.key = c.key where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres)
      order by (c.ord <= 4) desc nulls last, (w.lang = 'ko' and z.region = 'kr') desc, w.pop desc nulls last limit 1) w on true), '[]')) $function$;

create or replace function public.arc_sort_ask() returns int language plpgsql security definer set search_path to 'public' as $$
declare n int := 0; r record; q bigint;
begin
  delete from arc_sort_req;
  for r in with p as (select p.tmdb_id, (row_number() over (order by p.id) - 1) / 140 b from people p
      where p.merged_into is null and not coalesce(p.blocked, false) and p.name !~ '^[가-힣]' and p.tmdb_id is not null
        and not exists (select 1 from arc_sort_name s where s.person_id = p.id) and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
        and exists (select 1 from ip_cast c where c.tmdb_person = p.tmdb_id and c.profile is not null))
    select b, string_agg('"' || tmdb_id || '"', ' ') v from p group by b order by b limit 10
  loop
    select net.http_get('https://query.wikidata.org/sparql', jsonb_build_object('format', 'json', 'query',
      'SELECT ?t (SAMPLE(?k) AS ?l) (COUNT(DISTINCT ?i) AS ?n) (COUNT(DISTINCT ?z) AS ?c) WHERE { VALUES ?t {' || r.v || '} ?i wdt:P4985 ?t; wdt:P31 wd:Q5; rdfs:label ?k. FILTER(LANG(?k)="ko") OPTIONAL { VALUES ?z {wd:Q148 wd:Q865 wd:Q8646 wd:Q14773} ?i wdt:P27 ?z } } GROUP BY ?t'),
      jsonb_build_object('User-Agent', 'catalog-label-lookup/1.0', 'Accept', 'application/sparql-results+json'), 60000) into q;
    insert into arc_sort_req(req) values (q); n := n + 1;
  end loop;
  -- 영문 이름이 없는 외국 배우의 영문 이름
  for r in with p as (select p.tmdb_id, (row_number() over (order by p.id) - 1) / 140 b from arc_ppl_x x join people p on p.id = x.person_id
      where x.en is not null and _arc_en(null, p.name_en, p.name) is null and not exists (select 1 from arc_en_name o where o.person_id = p.id)
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden'))
    select b, string_agg('"' || tmdb_id || '"', ' ') v from p group by b order by b limit 5
  loop
    select net.http_get('https://query.wikidata.org/sparql', jsonb_build_object('format', 'json', 'query',
      'SELECT ?t (SAMPLE(?k) AS ?e) (COUNT(DISTINCT ?i) AS ?n) WHERE { VALUES ?t {' || r.v || '} ?i wdt:P4985 ?t; wdt:P31 wd:Q5; rdfs:label ?k. FILTER(LANG(?k)="en") } GROUP BY ?t'),
      jsonb_build_object('User-Agent', 'catalog-label-lookup/1.0', 'Accept', 'application/sparql-results+json'), 60000) into q;
    insert into arc_sort_req(req) values (q); n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.arc_sort_take() returns int language plpgsql security definer set search_path to 'public' as $$
declare n int; m int;
begin
  with r as (select jsonb_array_elements(h.content::jsonb #> '{results,bindings}') b from arc_sort_req q join net._http_response h on h.id = q.req where h.status_code = 200),
  l as (select p.id, normalize(btrim(b #>> '{l,value}'), nfc) ko from r join people p on p.tmdb_id = (b #>> '{t,value}')::bigint and p.merged_into is null
     where b #>> '{n,value}' = '1' and not (p.name ~ '[一-龥]' and p.name !~ '[ぁ-ヿ]' and ((b #>> '{c,value}')::int > 0 or p.region in ('cn', 'hk', 'tw'))))
  insert into arc_sort_name(person_id, ko, src) select id, regexp_replace(ko, '\s*\([^)]*\)$', ''), 'wikidata' from l where ko ~ '^[가-힣]' on conflict (person_id) do nothing;
  get diagnostics n = row_count;
  with r as (select jsonb_array_elements(h.content::jsonb #> '{results,bindings}') b from arc_sort_req q join net._http_response h on h.id = q.req where h.status_code = 200)
  insert into arc_en_name(person_id, en, src) select p.id, translate(b #>> '{e,value}', 'āīūēōĀĪŪĒŌ', 'aiueoAIUEO'), 'wikidata' from r join people p on p.tmdb_id = (b #>> '{t,value}')::bigint and p.merged_into is null
     where b #>> '{n,value}' = '1' and _arc_en(b #>> '{e,value}', null, null) is not null on conflict (person_id) do nothing;
  get diagnostics m = row_count; n := n + m;
  if n > 0 then perform arc_meta_refresh(); end if;
  return n;
end $$;

do $$ declare f text; begin
  foreach f in array array['arc_sort_ask()', 'arc_sort_take()', '_arc_ppl_x_calc()', '_arc_meta_calc()', 'arc_meta_refresh()', '_arc_en(text, text, text)', '_arc_key(text)'] loop execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop; end $$;

select arc_meta_refresh();
