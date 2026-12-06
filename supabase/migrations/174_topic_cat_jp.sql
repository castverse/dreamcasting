-- 12/5: 판 카테고리에 일본판(k2jp), 일드 한국판(jp2k) 허용
alter table public.topics drop constraint topics_cat_check;
alter table public.topics add constraint topics_cat_check check (cat = any (array['wn','k2','us2k','k2us','k2cn','k2tw','k2hk','k2jp','jp2k','ip2live','live2x','bio']));
