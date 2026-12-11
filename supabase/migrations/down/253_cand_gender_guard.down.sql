-- 253 되돌리기: 트리거와 함수 제거. 숨긴 후보는 그대로(12/10 밤 기준 253은 서버에 적용되지 않았음)
drop trigger if exists z_cand_gender on public.candidates;
drop function if exists public.trg_cand_gender();
