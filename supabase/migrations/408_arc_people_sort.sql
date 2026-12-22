-- 배우 도감 정렬(12/22 David): "알려진 순"(TMDB 인기도)을 빼고 이름순, 최근 작품순, 내 취향순. 규칙은 docs/rules/2026-12-22-actor-sort.md
set lock_timeout = '5s';

-- 1. 영어나 한자로만 적힌 외국 배우의 한글 이름(정렬 자리에만 씀. people.name과 화면 표기 규칙은 그대로)
create table if not exists public.arc_sort_name(person_id bigint primary key references public.people(id) on delete cascade, ko text not null, src text not null, at timestamptz not null default now());
alter table public.arc_sort_name enable row level security;
revoke all on public.arc_sort_name from anon, authenticated;
comment on table public.arc_sort_name is '배우 도감 이름순에서 쓸 한글 이름. src wikidata(번호 P4985가 같은 사람의 한국어 이름표) 또는 zhko(중화권, 중국어 발음)';

create table if not exists public.arc_sort_req(req bigint primary key, at timestamptz not null default now());
alter table public.arc_sort_req enable row level security;
revoke all on public.arc_sort_req from anon, authenticated;

-- 한글 이름이 없는 도감 배우를 위키데이터에 물음(한 달에 한 번)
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
  return n;
end $$;

-- 답을 받아 넣음. 한자 이름의 중화권 배우는 위키데이터 이름표가 한국식 한자음일 수 있어 넣지 않음(tools/actor_meta/zhko.py로 따로)
create or replace function public.arc_sort_take() returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  with r as (select jsonb_array_elements(h.content::jsonb #> '{results,bindings}') b from arc_sort_req q join net._http_response h on h.id = q.req where h.status_code = 200),
  l as (select p.id, normalize(btrim(b #>> '{l,value}'), nfc) ko from r join people p on p.tmdb_id = (b #>> '{t,value}')::bigint and p.merged_into is null
     where b #>> '{n,value}' = '1' and not (p.name ~ '[一-龥]' and p.name !~ '[ぁ-ヿ]' and ((b #>> '{c,value}')::int > 0 or p.region in ('cn', 'hk', 'tw'))))
  insert into arc_sort_name(person_id, ko, src) select id, regexp_replace(ko, '\s*\([^)]*\)$', ''), 'wikidata' from l where ko ~ '^[가-힣]' on conflict (person_id) do nothing;
  get diagnostics n = row_count;
  if n > 0 then perform arc_meta_refresh(); end if;
  return n;
end $$;

-- 중화권 배우: 중국어 발음(tools/actor_meta/zhko.py). 위키데이터에서 같은 사람임을 확인한 이름만
insert into arc_sort_name(person_id, ko, src) select v.id, v.ko, 'zhko' from (values
(5630,'바오치징'),(5763,'자오정핑'),(5074,'왕위안커'),(5900,'청위시'),(5022,'량징캉'),(5819,'우젠하오'),(5832,'옌청쉬'),(5607,'두원쩌'),(5851,'저우화젠'),(5896,'옌야룬'),(5788,'자오원쉬안'),(5099,'궈핀차오'),(6145,'정자잉'),(5974,'주샤오톈'),(6175,'어우양징'),(6253,'쑨자쥔'),(5597,'둥융'),(5696,'장이'),(5613,'니다훙'),(5796,'톈신'),(5913,'리쭝린'),(5083,'마사오화'),(5695,'천즈후이'),(5061,'왕칭샹'),(5839,'양유닝'),(5860,'왕린'),(5610,'랑웨팅'),(5916,'린즈루'),(5946,'황관즈'),(4891,'우첸위'),(4829,'장자닝'),(4654,'주이룽'),(4719,'펑위창'),(4708,'후이쉬안'),(4077,'양진화'),(4463,'위난'),(4794,'왕쭈란'),(4532,'랴오치즈'),(4627,'샤오선양'),(4967,'룽쭈얼'),(4017,'허페이위'),(5004,'장즈야오'),(4814,'천수'),(4656,'관샤오퉁'),(5017,'위안훙'),(4952,'정솽'),(4858,'진차오차오'),(4540,'주주'),(4136,'마녠셴'),(4641,'정카이'),(4169,'진스제'),(4098,'쩡페이츠'),(4580,'선텅'),(4769,'사오빙'),(4438,'왕뤄융'),(4778,'닝리'),(4091,'천옌페이'),(4347,'궈치린'),(4959,'주리란')
) v(id, ko) join people p on p.id = v.id and p.name ~ '[一-龥]' on conflict (person_id) do nothing;

-- 2. 정렬에 쓰는 값을 배우마다 하루 한 번 계산해 둠(arc_meta_refresh). 공개된 작품 사실만, 인기도는 쓰지 않음
create table if not exists public.arc_ppl_x(person_id bigint primary key, ini text not null, sn text not null, ly int, lt text, gen jsonb not null default '{}', ax real[], nw int not null default 0);
create index if not exists arc_ppl_x_ini on public.arc_ppl_x(ini);
alter table public.arc_ppl_x enable row level security;
revoke all on public.arc_ppl_x from anon, authenticated;
comment on table public.arc_ppl_x is '배우 도감 정렬 값: ini 첫 글자, sn 정렬 이름, ly와 lt 가장 최근 작품, gen 출연작 장르 비율, nw 작품 수, ax 연기 결 네 축 평균(3편 이상)';

create or replace function public._arc_ppl_x_calc() returns table(person_id bigint, ini text, sn text, ly int, lt text, gen jsonb, ax real[], nw int) language sql stable security definer set search_path to 'public' as $$
  with p as materialized (select p.id, p.tmdb_id, coalesce(s.ko, p.name) sn from people p left join arc_sort_name s on s.person_id = p.id
      where p.merged_into is null and p.tmdb_id is not null and exists (select 1 from ip_cast c where c.tmdb_person = p.tmdb_id and c.profile is not null)),
  c as materialized (select distinct p.id, w.key, w.title, w.year, w.genres, w.pop from p join ip_cast c on c.tmdb_person = p.tmdb_id join ip_work w on w.key = c.key where not _arc_skip(w.genres)),
  l as (select distinct on (id) id, year, title from c where year <= extract(year from now())::int order by id, year desc, pop desc nulls last, key),
  g as (select id, jsonb_object_agg(g, round(n / t, 3)) gen from (select c.id, x.g, count(*)::numeric n, sum(count(*)) over (partition by c.id) t from c cross join lateral unnest(c.genres) x(g) group by 1, 2) z group by 1),
  f as (select f.person_id id, array[avg(case substr(code,1,1) when 'W' then 1 else -1 end), avg(case substr(code,2,1) when 'L' then 1 else -1 end), avg(case substr(code,3,1) when 'M' then 1 else -1 end), avg(case substr(code,4,1) when 'G' then 1 else -1 end)]::real[] ax
      from film_type f where f.code is not null group by 1 having count(*) >= 3),
  n as (select id, count(*)::int nw from c group by 1)
  select p.id, _arc_ini(p.sn), p.sn, l.year, l.title, coalesce(g.gen, '{}'), f.ax, coalesce(n.nw, 0) from p left join l using (id) left join n using (id) left join g using (id) left join f using (id) $$;

create or replace function public._arc_meta_calc() returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with w as (select year, lang from ip_work where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)),
  p as (select x.ini i from arc_ppl_x x join people p on p.id = x.person_id where p.merged_into is null and not coalesce(p.blocked, false)
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')),
  r as (select rtype from _arc_role_v)
  select jsonb_build_object('works', (select count(*) from w), 'people', (select count(*) from p), 'roles', (select count(*) from r),
    'years', (select jsonb_agg(jsonb_build_array(year, n) order by year) from (select year, count(*) n from w group by 1) a),
    'inis', (select jsonb_object_agg(i, n) from (select i, count(*) n from p group by 1) b),
    'types', (select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from r where rtype is not null group by 1) c)) $function$;

create or replace function public.arc_meta_refresh() returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  create temp table if not exists _apx on commit drop as select * from _arc_ppl_x_calc();
  insert into arc_ppl_x as x select * from _apx on conflict (person_id) do update set ini = excluded.ini, sn = excluded.sn, ly = excluded.ly, lt = excluded.lt, gen = excluded.gen, ax = excluded.ax, nw = excluded.nw
    where (x.ini, x.sn, x.ly, x.lt, x.gen, x.ax, x.nw) is distinct from (excluded.ini, excluded.sn, excluded.ly, excluded.lt, excluded.gen, excluded.ax, excluded.nw);
  delete from arc_ppl_x x where not exists (select 1 from _apx a where a.person_id = x.person_id);
  drop table if exists _apx;
  insert into arc_cache(k, v, at) values ('meta', _arc_meta_calc(), now()) on conflict (k) do update set v = excluded.v, at = excluded.at;
end $function$;

-- 3. 배우 목록. p_ini가 비면 전체. 내 취향순의 배열은 게스트의 기기 기록(최애 배우 번호, 체험 표). 로그인하면 계정 기록만 씀
drop function if exists public.arc_people(text, text, int, int);
create or replace function public.arc_people(p_ini text default null, p_sort text default 'name', p_lim int default 30, p_off int default 0,
  p_fav bigint[] default '{}', p_rids bigint[] default '{}', p_cids bigint[] default '{}') returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  with p as materialized (select x.person_id id, p.name, p.region, p.tmdb_id, x.sn, x.ini, x.ly, x.lt, x.gen, x.ax, x.nw from arc_ppl_x x join people p on p.id = x.person_id
      where p.merged_into is null and not coalesce(p.blocked, false) and (coalesce(p_ini, '') = '' or x.ini = p_ini)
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
  z as (select *, row_number() over (order by tier desc, least(cn, 3) desc, sc desc, case when p_sort = 'recent' then ly end desc nulls last, ini = 'A-Z', sn collate "C", id) o from k order by o limit least(greatest(p_lim, 1), 60) offset greatest(p_off, 0))
  select jsonb_build_object('n', (select count(*) from p), 't', case when p_sort = 'taste' then exists (select 1 from sd) end, 'items', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', z.id, 'n', z.name, 'p', _arc_face(z.id),
      'ko', case when z.sn <> z.name then z.sn end, 'w', case when p_sort = 'recent' then z.lt else w.title end, 'y', case when p_sort = 'recent' then z.ly end)) order by z.o)
    from z left join lateral (select w.title from ip_cast c join ip_work w on w.key = c.key where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres)
      order by (c.ord <= 4) desc nulls last, (w.lang = 'ko' and z.region = 'kr') desc, w.pop desc nulls last limit 1) w on true), '[]')) $function$;

do $$ declare f text; begin
  foreach f in array array['arc_sort_ask()', 'arc_sort_take()', '_arc_ppl_x_calc()', '_arc_meta_calc()', 'arc_meta_refresh()'] loop execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop; end $$;
revoke all on function public.arc_people(text, text, int, int, bigint[], bigint[], bigint[]) from public;
grant execute on function public.arc_people(text, text, int, int, bigint[], bigint[], bigint[]) to anon, authenticated, service_role;

select arc_meta_refresh();
select arc_sort_ask();
-- 매달 6일(새 배우가 들어온 다음 날) 새 외국 배우의 한글 이름
select cron.schedule('dc-arc-sort-ask', '7 20 6 * *', 'select public.arc_sort_ask()');
select cron.schedule('dc-arc-sort-take', '12,32 20 6 * *', 'select public.arc_sort_take()');
