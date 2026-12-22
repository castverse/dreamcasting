-- 394 한국 작품 배우 연결 넓히기(12/22): 매달 갱신도 주요 배역 1편부터. 성우 검사(dc-voicescan, 16:25 UTC)보다 먼저 돌게 15시로 옮김
create or replace function public.arc_kr_kick(p_step text) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare c jsonb; b jsonb; y int := extract(year from now() at time zone 'Asia/Seoul')::int; id bigint;
begin
  select v into c from app_config ac where ac.k = 'arc_kr';
  if (c->'on') is distinct from 'true'::jsonb then return null; end if;
  if (select sum(pg_database_size(d.datname)) from pg_database d) > coalesce((c->>'max_mb')::numeric, 485) * 1000000 then return null; end if;
  b := case when p_step in ('tv', 'movie') then jsonb_build_object('sync', p_step, 'from', y - 1, 'to', y, 'dry', false)
            when p_step = 'people' then '{"people":80,"lead":1,"dry":false}'::jsonb end;
  if b is null then raise exception 'bad step'; end if;
  select net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/krlist',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-buddy-key', (select o.v from ops_secret o where o.k = 'buddy_wake')), body := b, timeout_milliseconds := 140000) into id;
  return id;
end $$;
select cron.schedule('dc-arc-kr-tv', '5 15 5 * *', $$select public.arc_kr_kick('tv')$$);
select cron.schedule('dc-arc-kr-movie', '10 15 5 * *', $$select public.arc_kr_kick('movie')$$);
select cron.schedule('dc-arc-kr-people', '15,20 15 5 * *', $$select public.arc_kr_kick('people')$$);
-- 새로 이은 배우 가운데 흔한 낱말이나 배역 이름으로 자주 쓰이는 이름
CREATE OR REPLACE FUNCTION public.news_names(p_text text)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with n as (
    select distinct name from (
      select name from cast_pool where not coalesce(blocked, false) union all select name from candidates where in_set union all select name from people where merged_into is null and not coalesce(blocked, false)
    ) s where name is not null and char_length(name) >= 2 and name ~ '[가-힣]'
  ), hit as (
    select name, strpos(p_text, name) pos from n
    where strpos(p_text, name) > 0
      and name not in ('주연','조연','태양','감독','하늘','사랑','우주','바다','소유','보아','가인','신인','대상','수상','배우','가수','작가','은하','한결','나라','다정','하나','진심','미소','기적','이유','영웅','이상','황해','여름','우연','강산','자두','성령','유신')
      and (name not in ('공유','이유','나나','비','별','하니','서린','보나','다영','도유','미연','민니','민서','민우','서준','시은','영훈','유준','재민','정웅','정진','정휘','주호','한민','호진','케빈','태미') or p_text ~ (name || '(,|와|과| 배우|\)|$)'))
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
