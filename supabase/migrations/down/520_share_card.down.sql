drop function if exists public.share_card_get(text);
drop function if exists public.share_card_src(text, jsonb);
drop table if exists public.share_card;
delete from public.edge_limit where fn = 'sharecard';
