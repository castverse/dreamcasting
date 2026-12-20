-- 376 (12/20 David): 팬 광고판 입찰과 소재 만들기를 저장 안 한 게스트 계정에도 엶. 로그인은 두 곳(모두 열림 화면, 나 탭)에서만 묻는다는 원칙.
-- 서버에 지금 있는 정의에서 저장 확인 줄만 뺌. 순위표(fl_board, pm_rank) 이름 노출은 그대로 저장한 계정만.
do $m$
declare d text;
begin
  d := pg_get_functiondef('public.ad_bid_put'::regproc);
  d := replace(d, 'if not public._acct_saved(u) then raise exception ''기록을 저장한 계정만 입찰할 수 있어요''; end if;', '');
  execute d;
  d := pg_get_functiondef('public.ad_creative_put'::regproc);
  d := replace(d, 'if not public._acct_saved(u) then raise exception ''기록을 저장한 계정만 팬 광고를 만들 수 있어요''; end if;', '');
  execute d;
end
$m$;
-- end of 376
