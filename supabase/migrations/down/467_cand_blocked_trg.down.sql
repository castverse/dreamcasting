-- 467 되돌리기. 466을 되돌리기 전에 먼저 실행할 것(_pool_blocked를 씀)
drop trigger if exists zz_cand_blocked on public.candidates;
drop function if exists public.trg_cand_blocked();
