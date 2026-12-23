-- 나 탭 알림 A안(12/23 David): 누른 알림 하나만 읽음으로. 본인 알림만 바뀜. 모두 읽음은 기존 read_notices(). 12/23 QA와 운영에 적용
create or replace function public.read_notice(p_id bigint) returns void
language sql security definer set search_path to 'public' as $$
  update notices set read = true where id = p_id and user_id = auth.uid() and not read $$;
revoke all on function public.read_notice(bigint) from public, anon;
grant execute on function public.read_notice(bigint) to authenticated;
