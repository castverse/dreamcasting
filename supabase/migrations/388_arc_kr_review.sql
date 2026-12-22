-- 388 한국 작품 도감 마지막 검토 반영(12/22)
-- 용량은 서버 전체 합으로 셈(무료 한도 500MB와 같은 기준)
create or replace function public.arc_kr_kick(p_step text) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare c jsonb; b jsonb; y int := extract(year from now() at time zone 'Asia/Seoul')::int; id bigint;
begin
  select v into c from app_config ac where ac.k = 'arc_kr';
  if (c->'on') is distinct from 'true'::jsonb then return null; end if;
  if (select sum(pg_database_size(d.datname)) from pg_database d) > coalesce((c->>'max_mb')::numeric, 485) * 1000000 then return null; end if;
  b := case when p_step in ('tv', 'movie') then jsonb_build_object('sync', p_step, 'from', y - 1, 'to', y, 'dry', false)
            when p_step = 'people' then '{"people":80,"lead":2,"dry":false}'::jsonb end;
  if b is null then raise exception 'bad step'; end if;
  select net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/krlist',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-buddy-key', (select o.v from ops_secret o where o.k = 'buddy_wake')), body := b, timeout_milliseconds := 140000) into id;
  return id;
end $$;
-- 출연 기록 쌓기: 합쳐진 사람은 빼고, 383이 새로 만든 사람은 후보나 원작 배우일 때만(한 명에 약 14KB, 배우 페이지에는 필요 없음). 유료 전환 뒤 kr_arc 줄을 뺄 것
create or replace function public.dc_credit_queue(lim integer default 30) returns table(id bigint, tmdb_id bigint, name text)
language sql stable security definer set search_path to 'public' as $function$
  with hot as (
    select coalesce(c.person_id, cp.person_id) pid from candidates c left join cast_pool cp on cp.id = c.pool_id where c.in_set
    union select p.id from people p join roles r on r.orig = p.name
  )
  select p.id, p.tmdb_id, p.name from people p
  where p.tmdb_id is not null and (p.credits_at is null or p.credits_at < now() - interval '30 days')
    and p.merged_into is null and (not p.srcs @> array['kr_arc'] or p.id in (select pid from hot))
  order by (p.id in (select pid from hot)) desc, p.pop desc nulls last
  limit lim;
$function$;
-- 흔한 낱말 이름: 서린, 보나는 배우로 읽힐 때만, 재현은 쉼표나 배우가 붙을 때만. 합쳐진 사람은 뺌
CREATE OR REPLACE FUNCTION public.news_names(p_text text)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with n as (
    select distinct name from (
      select name from cast_pool union all select name from candidates union all select name from people where merged_into is null
    ) s where name is not null and char_length(name) >= 2 and name ~ '[가-힣]'
  ), hit as (
    select name, strpos(p_text, name) pos from n
    where strpos(p_text, name) > 0
      and name not in ('주연','조연','태양','감독','하늘','사랑','우주','바다','소유','보아','가인','신인','대상','수상','배우','가수','작가','은하','한결','나라','다정','하나','진심','미소','기적','이유','영웅','이상','황해')
      and (name not in ('공유','이유','나나','비','별','하니','서린','보나') or p_text ~ (name || '(,|와|과| 배우|\)|$)'))
      and (name <> '재현' or p_text ~ '재현(,| 배우)|배우 재현')
      and p_text !~ (name || '\s*(감독|작가|PD|피디|대표|기자)')
      and p_text ~ ('(^|[^가-힣])' || regexp_replace(name, '([\.\(\)\[\]\*\+\?\^\$\|\\])', '\\\1', 'g') || '($|[^가-힣]|[이가은는을를과와의도만께에])')
  )
  select coalesce(array_agg(name order by pos), '{}') from (
    select h.name, h.pos from hit h
    where not exists (select 1 from hit o where o.name <> h.name and strpos(o.name, h.name) > 0)
    order by pos limit 6
  ) x
$function$;
