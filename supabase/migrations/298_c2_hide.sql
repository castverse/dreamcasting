-- 298 (12/12 David): 탐색 작품 큐레이션 "관심 없어요". 큐레이션 줄에서만 빼고(찾기와 전체 목록에는 남음), 숨긴 작품의 종류와 장르는 나를 위한 판 순위를 낮춤
create table if not exists public.c2_hide(user_id uuid not null references auth.users(id) on delete cascade, topic_id text not null, at timestamptz not null default now(), primary key(user_id, topic_id));
alter table public.c2_hide enable row level security;
create or replace function public.c2_hide_set(tid text, on_ boolean default true) returns void language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '로그인하고 이용해 주세요'; end if;
  if length(tid) > 80 then raise exception '작품 정보가 올바르지 않아요'; end if;
  if on_ then insert into c2_hide(user_id, topic_id) values (u, tid) on conflict do nothing;
  else delete from c2_hide where user_id = u and topic_id = tid; end if;
end $f$;
create or replace function public.my_c2_hide() returns text[] language sql security definer stable set search_path to 'public' as $f$
  select coalesce(array_agg(topic_id order by at desc), '{}') from (select topic_id, at from c2_hide where user_id = auth.uid() order by at desc limit 300) s
$f$;
revoke all on function public.c2_hide_set(text, boolean), public.my_c2_hide() from public;
grant execute on function public.c2_hide_set(text, boolean), public.my_c2_hide() to authenticated;
