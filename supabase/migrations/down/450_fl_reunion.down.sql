-- 450 되돌리기: 리그 재회 선(화면은 src/live_amfl.js AMFL_ON=false 먼저)
drop function if exists public.fl_ties(), public.fl_reunion(bigint[]), public.fl_swap(bigint, bigint);
