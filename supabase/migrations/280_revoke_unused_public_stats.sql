-- 12/11 해자 v2 사이트 1단계: 화면에서 쓰지 않는데 공개 키로 부를 수 있던 집계, 상관관계 함수의 실행 권한을 거둠
-- (서버 cron, 다른 security definer 함수, service role 호출은 그대로 동작)
revoke execute on function public.cs_match(bigint) from public, anon, authenticated;
revoke execute on function public.fire_refresh() from public, anon, authenticated;
revoke execute on function public.stats_overview() from public, anon, authenticated;
revoke execute on function public.stats_actor_board(integer) from public, anon, authenticated;
revoke execute on function public.stats_copicks(text) from public, anon, authenticated;
revoke execute on function public.fire_snapshot(date) from public, anon, authenticated;
revoke execute on function public.cf_fit(bigint, text) from public, anon, authenticated;
revoke execute on function public.cf_duel_rank(text, integer) from public, anon, authenticated;
revoke execute on function public.actor_popular(integer) from public, anon, authenticated;
revoke execute on function public.fire_events_day(date) from public, anon, authenticated;
revoke execute on function public.reveal_stats(bigint) from public, anon, authenticated;
