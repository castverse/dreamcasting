-- 481 되돌리기: 고치기 전 함수 정의로 (이미 열린 촉은 그대로 두고 정산됨)
do $x$ declare r record; begin
  for r in select def from backup.fndefs_20261228 loop execute r.def; end loop;
end $x$;
drop function if exists public.pm_gen_daily();
