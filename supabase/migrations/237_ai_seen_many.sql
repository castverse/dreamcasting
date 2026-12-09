-- 237 AI 추천함(#agent/inbox)을 열면 목록의 배역을 한 번에 "AI 추천을 본 배역"으로 기록(236 ai_seen). 한 번에 100개까지
create or replace function public.ai_seen_mark_many(p_rids bigint[]) returns void
 language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or p_rids is null then return; end if;
  insert into ai_seen(user_id, role_id)
    select auth.uid(), x from unnest(p_rids[1:100]) x where exists(select 1 from roles r where r.id = x)
    on conflict do nothing;
end $$;
revoke all on function public.ai_seen_mark_many(bigint[]) from public, anon;
grant execute on function public.ai_seen_mark_many(bigint[]) to authenticated;
