drop function if exists public.dna_taste_import();
delete from app_config where k = 'dna_taste';
-- 이미 넣은 출처는 숨김으로: update user_taste_src set status = 'hidden' where src = 'dna';
-- 출처 제약을 되돌리려면 dna 줄을 먼저 숨김이 아니라 지워야 하므로 제약은 그대로 둠(dna 허용이 남아도 무해)
