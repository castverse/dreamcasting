-- 12/6: 지금 소식 시트에 기사에 나온 배우를 모두 잇기.
-- 예전에는 뉴스를 찾을 때 쓴 대상 배우(news_targets)만 names에 넣어서, 함께 캐스팅된 배우는 빠졌음.
-- 후보 풀, 판 후보, 배우 사전에 있는 이름 가운데 제목과 요약에 나온 이름을 찾아 돌려줌.
create or replace function public.news_names(p_text text)
returns text[] language sql stable security definer set search_path = public as $$
  with n as (
    select distinct name from (
      select name from cast_pool union all select name from candidates union all select name from people
    ) s where name is not null and char_length(name) >= 2 and name ~ '[가-힣]'
  ), hit as (
    select name, strpos(p_text, name) pos from n
    where strpos(p_text, name) > 0
      -- 흔한 낱말과 같은 이름은 빼고, 공유처럼 낱말로도 쓰이는 이름은 쉼표나 와/과, 배우가 붙을 때만
      and name not in ('주연','조연','태양','감독','하늘','사랑','우주','바다','소유','보아','가인','신인','대상','수상','배우','가수','작가','은하','한결','나라','다정','하나','진심','미소','기적','이유','영웅')
      and (name not in ('공유','이유','나나','비','별') or p_text ~ (name || '(,|와|과| 배우|\)|$)'))
      -- 감독, 작가, PD로 나온 같은 이름(예: 이상민 감독)은 배우로 잇지 않음
      and p_text !~ (name || '\s*(감독|작가|PD|피디|대표|기자)')
      and p_text ~ ('(^|[^가-힣])' || regexp_replace(name, '([\.\(\)\[\]\*\+\?\^\$\|\\])', '\\\1', 'g') || '($|[^가-힣]|[이가은는을를과와의도만께에])')
  )
  select coalesce(array_agg(name order by pos), '{}') from (
    select h.name, h.pos from hit h
    where not exists (select 1 from hit o where o.name <> h.name and strpos(o.name, h.name) > 0)
    order by pos limit 6
  ) x
$$;
revoke all on function public.news_names(text) from public, anon, authenticated;
grant execute on function public.news_names(text) to service_role;

-- 이미 저장된 소식도 다시 채움(원래 이름은 앞에 그대로)
update news_item i set names = coalesce((
  select array_agg(v order by o) from (
    select v, min(o) o from unnest(coalesce(i.names, '{}') || public.news_names(i.title || ' ' || coalesce(i.summary, ''))) with ordinality u(v, o) group by v
  ) z
), '{}') where true;
