create or replace function public.dc_cat_region(cat text) returns text language sql immutable as $$
  select case cat when 'k2us' then 'intl' when 'k2cn' then 'cn' when 'k2tw' then 'tw' when 'k2hk' then 'hk' when 'k2jp' then 'jp' else 'kr' end
$$;
