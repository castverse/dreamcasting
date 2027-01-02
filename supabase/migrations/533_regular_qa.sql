-- 1/2 정기 QA에서 찾은 것(docs/rules/2027-01-02-regular-qa.md)
-- 1) 같은 상이 표기만 달라 두 번 남던 것: 연도, 띄어쓰기, 부문, 남녀 표기를 떼고 비교
create or replace function public._award_key(a text) returns text language sql immutable set search_path to 'public' as $$
  select regexp_replace(replace(regexp_replace(coalesce(a, ''),
    '(19|20)\d{2}|제\s*\d+\s*회|다날|부문|남자|여자|남우|여우|(장편|중편|단편|미니시리즈|일일|주말|연속극)[\s,/]*((드라마|연속극|액션|로맨스|휴먼|코미디|판타지|장르)[\s,/]*)*', '', 'g'),
    '연기상', '상'), '[^가-힣A-Za-z0-9]', '', 'g')
$$;
create or replace function public.award_news_dedupe() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if exists (select 1 from public.award_news a where a.name = new.name and a.year is not distinct from new.year and _award_key(a.award) = _award_key(new.award)) then
    return null;
  end if;
  return new;
end $$;

-- 2) 추천 풀의 배우와 이름만 같은 다른 사람에게 붙은 후보는 판에 내지 않음(사진과 페이지가 다른 사람 것이 됨)
create or replace function public.link_candidate_person() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.person_id is null and new.pool_id is not null then
    select coalesce(p.merged_into, p.id) into new.person_id from cast_pool cp join people p on p.id = cp.person_id where cp.id = new.pool_id;
  end if;
  if new.person_id is null then
    new.person_id := resolve_person(new.name);
    if new.in_set and new.pool_id is not null and new.person_id is not null and exists (
      select 1 from cast_pool cp join people p on p.id = new.person_id
      where cp.id = new.pool_id and cp.tmdb_id is not null and p.tmdb_id is not null and cp.tmdb_id <> p.tmdb_id
        and cp.birth is not null and p.birth is not null and cp.birth::text <> p.birth::text) then
      new.in_set := false;
    end if;
  end if;
  return new;
end $$;

-- 3) 배역 이름을 고치면 그 판 후보 소개를 다시 씀(예전 영어 이름이 이유 문구에 남던 것)
create or replace function public._role_ch_blurb() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  update candidates c set blurb_at = null from roles r where r.topic_id = new.topic_id and c.role_id = r.id and c.in_set and c.blurb_at is not null;
  return null;
end $$;
drop trigger if exists role_ch_blurb on public.roles;
create trigger role_ch_blurb after update of ch on public.roles for each row when (old.ch is distinct from new.ch) execute function public._role_ch_blurb();

-- 4) 올해 작품이라도 아직 공개 전이면 연기 평가를 받지 않음(작품 평가 rate_work와 같게)
create or replace function public.rate_perf(pid bigint, med text, tid integer, ttl text, yr integer, chr text, sc integer, rv text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := me(); perf bigint; first boolean; n int; a numeric; tp text;
begin
  if sc < 0 or sc > 100 then raise exception '점수는 0~100점이에요'; end if;
  if (yr is not null and yr > extract(year from now())::int) or exists (select 1 from _arc_soon_v v where v.key = med || ':' || tid and v.soon) then raise exception '아직 공개되지 않은 작품은 평가할 수 없어요'; end if;
  if not exists(select 1 from people where id = pid) then raise exception '배우를 찾을 수 없어요'; end if;
  select id into tp from topics where work->>'tmdb_id' = tid::text limit 1;
  insert into performances(person_id, media, tmdb_id, title, year, ch, topic_id) values (pid, med, tid, left(btrim(ttl), 80), yr, nullif(left(btrim(coalesce(chr,'')), 40), ''), tp)
    on conflict (person_id, media, tmdb_id) do update set ch = coalesce(performances.ch, excluded.ch) returning id into perf;
  if (select hidden from performances where id = perf) then raise exception '평가할 수 없는 항목이에요'; end if;
  first := not exists(select 1 from perf_scores where user_id = u and perf_id = perf);
  insert into perf_scores(user_id, perf_id, score, review) values (u, perf, sc, nullif(left(btrim(coalesce(rv,'')), 200), ''))
    on conflict (user_id, perf_id) do update set score = excluded.score, review = excluded.review, updated_at = now();
  if first then perform award(u, 5, '연기 평가', 'perf:' || perf); end if;
  insert into events(kind, user_id, person_id, value, meta) values ('perf_score', u, pid, sc, jsonb_build_object('perf', perf, 'tmdb', tid, 'media', med, 'year', yr));
  select count(*), round(avg(score),1) into n, a from perf_scores where perf_id = perf;
  return jsonb_build_object('perf', perf, 'n', n, 'avg', a);
end $function$;
