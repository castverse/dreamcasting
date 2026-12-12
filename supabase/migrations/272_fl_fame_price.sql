-- 272 리그 섭외 등급을 경력과 유명도 중심으로(12/11 David: 정국, 앤 해서웨이가 원석 8로 나온 문제, 지금 라운드에 바로 적용)
-- 예전: 앱 안 화력 순위만(1~10위 30, ~30위 24, ~80위 18, ~200위 12, 나머지 8). 라운드 시작 때 활동이 적어 86%가 원석
-- 새 점수(시장 배우 안 백분위 가중합): 위키백과 언어판 수(Wikidata sitelinks, TMDB 인물 id P4985로 찾음) 0.6,
--   TMDB 인기도 0.15(이 둘은 한국 배우와 그 밖을 나눠 백분위, 할리우드만 스타가 되지 않게), 연기 경력(필모 작품 수, 원작 DB 주연 횟수) 0.1, 수상 0.05, 앱 안 화력 0.1
-- 등급: 상위 6% 스타 30, 18%까지 주연급 24, 40%까지 중견 18, 70%까지 라이징 12, 나머지 원석 8
create table if not exists fl_fame (person_id bigint primary key references people(id), sitelinks int, at timestamptz default now());
alter table fl_fame enable row level security;
create table if not exists fl_fame_req (req bigint primary key, at timestamptz default now());

-- Wikidata SPARQL로 위키백과 언어판 수를 묻는 요청을 보냄(150명씩). 응답은 fl_fame_collect가 읽음
create or replace function fl_fame_fetch(lim int default 1500) returns int language plpgsql security definer set search_path to 'public' as $$
declare ids text[]; q text; n int := 0; r bigint;
begin
  for ids in
    select array_agg(t) from (
      select '"'||p.tmdb_id::text||'"' t, (row_number() over () - 1) / 150 g
      from people p left join fl_fame f on f.person_id = p.id
      where p.tmdb_id is not null and (f.person_id is null or f.at < now() - interval '30 days')
        and exists (select 1 from fl_price x where x.person_id = p.id)
      limit lim) z group by g
  loop
    q := 'SELECT ?t ?n WHERE { VALUES ?t {'||array_to_string(ids,' ')||'} ?i wdt:P4985 ?t; wikibase:sitelinks ?n }';
    select net.http_get(url := 'https://query.wikidata.org/sparql?format=json&query='||replace(replace(replace(replace(q,' ','%20'),'{','%7B'),'}','%7D'),'"','%22'),
      headers := '{"User-Agent":"castverse/1.0 (support@castverse.app)","Accept":"application/sparql-results+json"}'::jsonb, timeout_milliseconds := 30000) into r;
    insert into fl_fame_req(req) values (r); n := n + 1;
  end loop;
  return n;
end $$;

create or replace function fl_fame_collect() returns int language plpgsql security definer set search_path to 'public' as $$
declare rq record; b jsonb; n int := 0;
begin
  for rq in select q.req, h.content, h.status_code from fl_fame_req q join net._http_response h on h.id = q.req loop
    if rq.status_code = 200 then
      for b in select jsonb_array_elements(rq.content::jsonb->'results'->'bindings') loop
        insert into fl_fame(person_id, sitelinks, at)
        select p.id, (b->'n'->>'value')::int, now() from people p where p.tmdb_id = (b->'t'->>'value')::bigint
        on conflict (person_id) do update set sitelinks = greatest(fl_fame.sitelinks, excluded.sitelinks), at = now();
        n := n + 1;
      end loop;
    end if;
    delete from fl_fame_req where req = rq.req;
  end loop;
  -- 위키데이터에 없는 배우는 0으로 남겨 다시 묻지 않게(30일 뒤 다시)
  insert into fl_fame(person_id, sitelinks) select p.id, 0 from people p
   where exists (select 1 from fl_price x where x.person_id = p.id) and not exists (select 1 from fl_fame f where f.person_id = p.id)
     and not exists (select 1 from fl_fame_req) on conflict do nothing;
  return n;
end $$;
revoke all on function fl_fame_fetch(int), fl_fame_collect() from public, anon, authenticated;

create or replace function fl_tier_score() returns table(person_id bigint, cost int) language sql stable security definer set search_path to 'public' as $$
  with m as (
    select p.id, coalesce(p.region, '') = 'kr' kr,
      ln(1 + coalesce(f.sitelinks, 0)) s_fame,
      greatest(coalesce(p.pop, 0), coalesce((select max(cp.pop) from cast_pool cp where cp.tmdb_id = p.tmdb_id), 0)) s_pop,
      greatest(coalesce((p.profile->>'n_works')::int, 0), (select count(*) from ip_cast c where c.tmdb_person = p.tmdb_id and c.ord <= 2) * 4) s_car,
      coalesce(jsonb_array_length(case when jsonb_typeof(p.profile->'awards') = 'array' then p.profile->'awards' end), 0) s_aw,
      -coalesce((select d.rank from fire_daily d where d.person_id = p.id order by d.day desc limit 1), 100000) s_fire
    from people p left join fl_fame f on f.person_id = p.id
    where p.id in (select x.person_id from fl_price x)),
  r as (select id, .6 * percent_rank() over (partition by kr order by s_fame) + .15 * percent_rank() over (partition by kr order by s_pop)
          + .1 * percent_rank() over (order by s_car) + .05 * percent_rank() over (order by s_aw) + .1 * percent_rank() over (order by s_fire) sc from m),
  q as (select id, percent_rank() over (order by sc desc) pr from r)
  select id, case when pr < .06 then 30 when pr < .18 then 24 when pr < .40 then 18 when pr < .70 then 12 else 8 end from q
$$;
revoke all on function fl_tier_score() from public, anon, authenticated;

-- 새 라운드 값은 새 점수로(새로 들어온 배우는 일단 원석 8로 넣고 매일 다시 매김)
create or replace function public.fl_prices(r integer) returns void language plpgsql security definer set search_path to 'public' as $function$
declare ids bigint[];
begin
  with ins as (
    insert into fl_price(round, person_id, cost)
    select r, p.id, 8
    from people p
    where not coalesce(p.blocked, false) and p.died is null and p.tmdb_id is not null
      and exists (select 1 from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
                  where c.person_id = p.id and c.kind = 'actor' and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()))
    on conflict do nothing returning person_id)
  select array_agg(person_id) into ids from ins;
  -- 새로 들어온 배우만 새 점수로 값을 매김(라운드 중 기존 값은 그대로)
  if ids is not null then
    update fl_price x set cost = s.cost from fl_tier_score() s where x.round = r and x.person_id = s.person_id and x.person_id = any(ids);
  end if;
end $function$;

-- 지금 라운드에 바로 적용하는 함수(개발 중 12/11 David 결정). 이미 모신 배우의 값도 같이 바꿈
create or replace function fl_reprice_now() returns int language plpgsql security definer set search_path to 'public' as $$
declare r int; n int;
begin
  select max(round) into r from fl_price;
  update fl_price x set cost = s.cost from fl_tier_score() s where x.round = r and x.person_id = s.person_id and x.cost <> s.cost;
  get diagnostics n = row_count;
  update fl_pick k set cost = x.cost from fl_price x where k.round = r and x.round = r and x.person_id = k.person_id and k.dropped_at is null and k.cost <> x.cost;
  return n;
end $$;
revoke all on function fl_reprice_now() from public, anon, authenticated;

-- 적용 기록(12/11): backup_table('fl_price'), backup_table('fl_pick') 뒤 fl_fame_fetch, fl_fame_collect(1,312명 중 1,229명 찾음), fl_reprice_now()로 907명 값이 바뀜
-- 새 분포: 스타 30 79명, 주연급 24 157명, 중견 18 289명, 라이징 12 393명, 원석 8 394명
-- cron(12/11 David 승인 후 등록, jobid 82, 83): dc-fl-fame-fetch(매일 20:23 UTC), dc-fl-fame-collect(20:28 UTC). 새로 들어온 배우는 fl_prices가 들어올 때 새 점수로 값을 매김
-- select cron.schedule('dc-fl-fame-fetch','23 20 * * *',$$select fl_fame_fetch()$$); select cron.schedule('dc-fl-fame-collect','28 20 * * *',$$select fl_fame_collect()$$);
