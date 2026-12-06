-- 12/6 카테고리 재정의(David): 한국판, 미국판, 중국판, 일본판의 후보는 국적이 아니라 "그 나라 작품에 한 번이라도 나온 배우"
-- cast_pool.regions: 그 배우가 나온 작품(ip_cast + ip_work.countries)의 나라 권역 + 원래 region. recommend는 region 대신 regions에 그 판의 권역이 들어 있는지로 후보를 고름
-- 권역 코드: kr 한국, intl 미국(영어권 할리우드), cn 중국, tw 대만, hk 홍콩, jp 일본
alter table public.cast_pool add column if not exists regions text[];
create or replace function public.pool_regions_refresh() returns integer
 language sql security definer set search_path to 'public'
as $function$
  with m as (select c.tmdb_person pid, unnest(w.countries) ct from ip_cast c join ip_work w on w.key = c.key where c.tmdb_person is not null),
  r as (select pid, array_agg(distinct case ct when 'KR' then 'kr' when 'US' then 'intl' when 'CN' then 'cn' when 'TW' then 'tw' when 'HK' then 'hk' when 'JP' then 'jp' end)
          filter (where ct in ('KR','US','CN','TW','HK','JP')) rg from m group by pid),
  u as (update cast_pool p set regions = (select array_agg(distinct x) from unnest(coalesce(r.rg, '{}') || array[p.region]) x where x is not null)
        from (select p2.id, r.rg from cast_pool p2 left join r on r.pid = p2.tmdb_id) r where r.id = p.id returning 1)
  select count(*)::int from u
$function$;
revoke execute on function public.pool_regions_refresh() from public, anon, authenticated;
select public.pool_regions_refresh();
-- 일드 한국판(jp2k)은 한국판(us2k)으로 합침: 한국 밖 작품을 한국 작품에 나온 배우로
update public.topics set cat = 'us2k' where cat = 'jp2k';
