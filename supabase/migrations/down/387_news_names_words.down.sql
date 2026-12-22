CREATE OR REPLACE FUNCTION public.news_names(p_text text)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with n as (
    select distinct name from (
      select name from cast_pool union all select name from candidates union all select name from people
    ) s where name is not null and char_length(name) >= 2 and name ~ '[가-힣]'
  ), hit as (
    select name, strpos(p_text, name) pos from n
    where strpos(p_text, name) > 0
      and name not in ('주연','조연','태양','감독','하늘','사랑','우주','바다','소유','보아','가인','신인','대상','수상','배우','가수','작가','은하','한결','나라','다정','하나','진심','미소','기적','이유','영웅')
      and (name not in ('공유','이유','나나','비','별') or p_text ~ (name || '(,|와|과| 배우|\)|$)'))
      and p_text !~ (name || '\s*(감독|작가|PD|피디|대표|기자)')
      and p_text ~ ('(^|[^가-힣])' || regexp_replace(name, '([\.\(\)\[\]\*\+\?\^\$\|\\])', '\\\1', 'g') || '($|[^가-힣]|[이가은는을를과와의도만께에])')
  )
  select coalesce(array_agg(name order by pos), '{}') from (
    select h.name, h.pos from hit h
    where not exists (select 1 from hit o where o.name <> h.name and strpos(o.name, h.name) > 0)
    order by pos limit 6
  ) x
$function$;
