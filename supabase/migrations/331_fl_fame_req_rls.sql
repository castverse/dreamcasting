-- 12/15 Supabase 보안 경고(rls_disabled_in_public): fl_fame_req만 RLS가 꺼져 있어 anon도 읽기, 쓰기, 삭제가 가능했음.
-- 이 표는 security definer 함수(fl_fame_fetch, fl_fame_collect, 소유자 postgres)만 쓰므로 RLS를 켜고 공개 권한을 회수해도 동작은 그대로.
alter table public.fl_fame_req enable row level security;
revoke all on table public.fl_fame_req from anon, authenticated;
