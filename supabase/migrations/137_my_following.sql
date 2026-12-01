-- 촉 순위표 팔로우 버튼 상태용: 내가 따르는 닉네임 목록
create or replace function public.my_following() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(p.nickname), '[]'::jsonb) from user_follow f join profiles p on p.id = f.followee where f.follower = auth.uid()
$$;
grant execute on function public.my_following() to authenticated;
