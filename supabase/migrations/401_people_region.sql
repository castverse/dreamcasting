-- 한국 배우로 잘못 들어간 외국 배우 바로잡기(12/22). 한국 작품에 나온 것만으로 region 'kr'이 된 사람들이 있었고,
-- 후보 풀은 주간 수집(dc-pool-weekly)이 한국 작품 출연진을 모두 'kr'로 다시 써서 고쳐도 되돌아왔음
-- 한국계 배우(스티븐 연, 존 조, 성 강, 릭 윤, 랜들 덕 김, 다니엘 헤니 등)와 재일 교포, 출신을 확인하지 못한 사람은 그대로 둠
-- 직전 백업 backup.people, backup.cast_pool(20261222_2308)
set lock_timeout = '5s';

create table if not exists public.people_region_fix(person_id bigint primary key references public.people(id) on delete cascade, old_region text, new_region text, at timestamptz not null default now());
alter table public.people_region_fix enable row level security;
revoke all on public.people_region_fix from anon, authenticated;

with f(id, r) as (values
  (43,'jp'),(214,'jp'),(416,'jp'),(479,'jp'),(480,'jp'),(481,'jp'),(482,'jp'),(483,'jp'),(484,'jp'),(485,'jp'),(495,'jp'),(507,'jp'),(508,'jp'),(514,'jp'),(527,'jp'),(563,'jp'),(796,'jp'),(803,'jp'),(1161,'jp'),(1494,'jp'),
  (277,'intl'),(341,'intl'),(396,'intl'),(399,'intl'),(427,'intl'),(506,'intl'),(558,'intl'),(631,'intl'),(863,'intl'),(868,'intl'),(943,'intl'),(964,'intl'),(965,'intl'),(971,'intl'),(979,'intl'),(985,'intl'),(1010,'intl'),(1045,'intl'),(1047,'intl'),(1048,'intl'),(1148,'intl'),
  (1438,'intl'),(1440,'intl'),(1441,'intl'),(1548,'intl'),(1550,'intl'),(1553,'intl'),(1554,'intl'),(1703,'intl'),(6565,'intl'),
  (500,'hk'),(649,'hk'),(1583,'cn'),
  -- 비어 있던 외국 배우(출생지로 확인)
  (9507,'jp'),(9129,'jp'),(9132,'jp'),(9139,'jp'),(9169,'jp'),(9194,'jp'),(9388,'jp'),(8840,'jp'),(9640,'jp'),(9161,'hk'),(9170,'hk'),(9142,'cn'),(8827,'intl'),(9130,'intl'),(9131,'intl'),(9344,'intl'),(9550,'intl'),
  -- 외국으로 적혀 있거나 비어 있던 한국 배우
  (6206,'kr'),(22,'kr'),(6486,'kr'),(6414,'kr')
), k as (
  select id, r from f union
  select id, 'kr' from people where region is null and merged_into is null and name ~ '^[가-힣]{2,4}( \(.*\))?$' and coalesce(pob, profile->>'place', '') ~* 'korea|한국|韩国|韓國|corea|corée'
), o as (
  insert into people_region_fix(person_id, old_region, new_region) select p.id, p.region, k.r from k join people p on p.id = k.id where p.region is distinct from k.r on conflict do nothing returning person_id, new_region
) update people p set region = o.new_region, updated_at = now() from o where p.id = o.person_id;

-- 가수 이현(8eight)의 후보 풀 줄이 이름만 같은 중국 배우에게 이어져 있던 것
update cast_pool set person_id = null where id = 1091 and person_id = 4682;

-- 후보 풀의 'kr'은 사람 기록이 다른 나라면 그 나라를 따름. 사람 기록이 아직 없으면 한국 성이 없는 여러 낱말 이름만 해외로 봄(활동명 한 낱말은 그대로)
create or replace function public._pool_region_kr() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r text;
begin
  if new.region = 'kr' then
    select p.region into r from people p where p.id = new.person_id;
    if r is null and new.tmdb_id is not null then select p.region into r from people p where p.tmdb_id = new.tmdb_id; end if;
    if r is null and new.src like 'tmdb_kr%' and new.name !~ '^[가-힣]{1,4}$' and new.name ~ ' ' and coalesce(new.name_en, '') !~ '[가-힣]'
      and not exists (select 1 from unnest(string_to_array('김 이 박 최 정 강 조 윤 장 임 한 오 서 신 권 황 안 송 류 유 전 홍 고 문 양 손 배 백 허 남 심 노 하 곽 성 차 주 우 구 민 진 지 엄 채 원 천 방 공 현 변 추 도 소 석 선 설 연 표 명 기 나 맹 여 탁 봉 금 은 예', ' ')) s where _ko_surname_ok(s, coalesce(new.name_en, new.name))) then r := 'intl'; end if;
    if r is not null and r <> 'kr' then
      new.region := r; new.regions := array_append(array_remove(coalesce(new.regions, '{}'), 'kr'), r);
      select array_agg(distinct x) into new.regions from unnest(new.regions) x;
    end if;
  end if;
  return new;
end $$;
revoke all on function public._pool_region_kr() from public, anon, authenticated;
drop trigger if exists a_pool_region_kr on public.cast_pool;
create trigger a_pool_region_kr before insert or update of region, person_id on public.cast_pool for each row execute function public._pool_region_kr();
update cast_pool c set region = 'kr' where region = 'kr' and (person_id is null and src like 'tmdb_kr%' or exists (select 1 from people p where (p.id = c.person_id or p.tmdb_id = c.tmdb_id) and p.region is not null and p.region <> 'kr'));
update cast_pool c set region = 'kr', regions = array['kr'] where id = 7876 and person_id = 6206;

-- 한국판 후보에 한국 배우로 들어가 있던 두 사람(표 없음, 배역마다 후보 5명 이상 남음)
update candidates c set in_set = false from roles r, topics t where r.id = c.role_id and t.id = r.topic_id and t.cat = 'us2k' and c.person_id in (500, 649) and c.in_set and not exists (select 1 from votes v where v.candidate_id = c.id);

-- 이름이 정확히 같은 사람을 별칭이 같은 사람보다 먼저(이름을 나눈 뒤 "황보"가 "황보 (봉신연의)"로 가지 않게)
create or replace function public.resolve_person(nm text) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare tid bigint; pid bigint; n text := btrim(nm);
begin
  select id into pid from people where name = n or n = any(aliases) order by (merged_into is null) desc, (name = n) desc, (tmdb_id is not null) desc, pop desc nulls last limit 1;
  if pid is not null then return pid; end if;
  select nullif(url,'')::bigint into tid from tmdb_cache where k = 'pid:' || n;
  if tid is null then return null; end if;
  insert into people(tmdb_id, name) values (tid, n) on conflict (tmdb_id) do update set aliases = case when people.name = n or n = any(people.aliases) then people.aliases else people.aliases || n end
    returning id into pid;
  return pid;
end $$;

-- 매달 들어오는 배우(arc_ppl_put): 출생지가 없을 때 한글 이름만 보던 것에 로마자 이름의 성까지 확인. 출생지 표기는 중국어, 스페인어, 프랑스어도 봄
do $do$
declare d text := pg_get_functiondef('public.arc_ppl_put(jsonb,boolean)'::regprocedure); a text := $x$case when r.pob ~* 'korea|한국|대한민국' or (coalesce(r.pob, '') = '' and nm ~ '^[가-힣]{2,4}$') then 'kr' end$x$;
begin
  if strpos(d, a) = 0 then raise exception 'arc_ppl_put 내용이 달라졌어요'; end if;
  execute replace(d, a, $y$case when r.pob ~* 'korea|한국|대한민국|韩国|韓國|corea|corée' or (coalesce(r.pob, '') = '' and nm ~ '^[가-힣]{2,4}$' and (r.en is null or _ko_surname_ok(nm, r.en))) then 'kr' end$y$);
end $do$;

-- 이름을 나눈 사람(name_tags)은 새 줄이 들어오거나 주간 수집이 이름을 다시 써도 나눈 이름으로
create or replace function public._name_tag_keep() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare t bigint; i bigint; n text; j jsonb := to_jsonb(new);
begin
  i := (j->>'person_id')::bigint; t := coalesce(j->>'tmdb_person', j->>'tmdb_id')::bigint;
  if i is not null then select g.base || ' (' || g.label || ')' into n from name_tags g where g.person_id = i and g.base = new.name;
  elsif t is not null then select g.base || ' (' || g.label || ')' into n from name_tags g join people p on p.id = g.person_id where p.tmdb_id = t and g.base = new.name; end if;
  if n is not null then new.name := n; end if;
  return new;
end $$;
revoke all on function public._name_tag_keep() from public, anon, authenticated;
drop trigger if exists zz_name_tag on public.cast_pool;
create trigger zz_name_tag before insert or update of name, person_id on public.cast_pool for each row execute function public._name_tag_keep();
drop trigger if exists zz_name_tag on public.candidates;
create trigger zz_name_tag before insert or update of name, person_id on public.candidates for each row execute function public._name_tag_keep();
drop trigger if exists zz_name_tag on public.ip_cast;
create trigger zz_name_tag before insert or update of name on public.ip_cast for each row execute function public._name_tag_keep();
