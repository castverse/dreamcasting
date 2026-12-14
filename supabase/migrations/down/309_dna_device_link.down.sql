drop function if exists public.sid_claim(text, text);
drop function if exists public.dna_fit(text, text);
drop function if exists public.dna_save(text, jsonb);
-- 표는 지우지 않음(무인 작업 삭제 금지). 필요하면 David 확인 뒤 drop table public.dna_result, public.device_link;
