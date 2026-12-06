-- 12/5: 후보 풀에 일본 배우(region jp) 허용. 일본판(k2jp) 후보용
alter table public.cast_pool drop constraint cast_pool_region_check;
alter table public.cast_pool add constraint cast_pool_region_check check (region = any (array['kr','intl','cn','tw','hk','jp']));
