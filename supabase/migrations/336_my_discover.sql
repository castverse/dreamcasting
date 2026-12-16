-- 12/15 나 탭 개편 미리보기 '추천' 탭: 내 취향 결과 맞는데 아직 안 고른 배역과 모르는 배우(본인 데이터와 공개 정보만, T1). 서버 반영됨
create or replace function public.my_discover(lim int default 5) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false); end if;
  return _taste_match_o(auth.uid(), least(greatest(coalesce(lim, 5), 1), 8));
end $$;
revoke all on function public.my_discover(int) from public, anon;
grant execute on function public.my_discover(int) to authenticated;

-- 12/15 MCP briefing이 읽기 전용 트랜잭션에서 기록(insert)을 하다 실패하던 것: 함수를 volatile로(서버 반영됨)
alter function public.mcp_briefing(bigint) volatile;
alter function public._mcp_quota(bigint, text, integer) volatile;
