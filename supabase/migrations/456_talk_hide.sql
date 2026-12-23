-- 456 (12/23 David): 이야기 탭에서 옆으로 밀어 숨긴 카드는 다시 나오지 않게. 본인 기록만, 등급 T1(내 데이터)
create table if not exists public.talk_hide(user_id uuid not null references auth.users(id) on delete cascade, k text not null, at timestamptz not null default now(), primary key(user_id, k));
alter table public.talk_hide enable row level security;
revoke all on table public.talk_hide from public, anon, authenticated;
create or replace function public.talk_hide_set(p_ks text[], p_on boolean default true) returns void language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '로그인하고 이용해 주세요'; end if;
  if coalesce(cardinality(p_ks), 0) > 100 or exists(select 1 from unnest(p_ks) x where x is null or x !~ '^[tnm]:[0-9]{1,18}$') then raise exception '카드 정보가 올바르지 않아요'; end if;
  if p_on then
    insert into talk_hide(user_id, k) select distinct u, x from unnest(p_ks) x on conflict do nothing;
    -- 한 사람에 최근 1,000개까지만
    delete from talk_hide h using (select k from talk_hide where user_id = u order by at desc, k offset 1000) o where h.user_id = u and h.k = o.k;
  else delete from talk_hide where user_id = u and k = any(p_ks); end if;
end $f$;
create or replace function public.my_talk_hide() returns text[] language sql security definer stable set search_path to 'public' as $f$
  select coalesce(array_agg(k order by at), '{}') from talk_hide where user_id = auth.uid()
$f$;
revoke all on function public.talk_hide_set(text[], boolean), public.my_talk_hide() from public, anon;
grant execute on function public.talk_hide_set(text[], boolean), public.my_talk_hide() to authenticated;
