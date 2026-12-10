-- 253 되돌리기: 트리거와 함수 제거. 숨긴 후보는 그대로(253 적용 시점에 숨긴 행은 0건, 12/10 확인)
drop trigger if exists z_cand_gender on public.candidates;
drop function if exists public.trg_cand_gender();
