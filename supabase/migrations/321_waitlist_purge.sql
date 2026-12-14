-- 12/14 David: 대기 명단 이메일은 알림을 보낸 뒤 또는 신청일로부터 1년 중 먼저 오는 때 파기(신청 동의 문구, 개인정보처리방침 2027-01-14판 1, 7번)
create or replace function public.waitlist_purge() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  delete from waitlist where notified_at is not null or created_at < now() - interval '1 year';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.waitlist_purge() from public, anon, authenticated;
select cron.schedule('dc-waitlist-purge', '7 11 * * *', 'select public.waitlist_purge()');
