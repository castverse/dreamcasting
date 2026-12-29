-- 489 내 도감 책 순서(12/29 David, 시안 60 A안): 책장에서 끌어서 놓은 순서를 계정에 저장
-- ks: 작품 번호를 놓은 순서대로(뺀 책도 자리를 기억). 여기 없는 새 책은 화면이 맨 앞에 세움(src/live_shelf_pick.js shoSort). T1 내 데이터. 되돌리기 down/489_shelf_order.down.sql
create table if not exists public.user_shelf_order (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ks text[] not null default '{}',
  at timestamptz not null default now(),
  check (cardinality(ks) <= 1200));
alter table public.user_shelf_order enable row level security;
revoke all on public.user_shelf_order from public, anon, authenticated;

create or replace function public.shelf_order_get()
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce((select to_jsonb(o.ks) from user_shelf_order o where o.user_id = auth.uid()), '[]'::jsonb);
$function$;

create or replace function public.shelf_order_put(p_ks text[])
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); a text[];
begin
  if u is null then raise exception 'login_required'; end if;
  if coalesce(cardinality(p_ks), 0) > 1200 then raise exception '책장에는 1200권까지 놓을 수 있어요'; end if;
  perform api_quota_hit('shelf_order_put', 1500, 4000);
  select coalesce(array_agg(k order by o), '{}') into a
    from (select x.k, min(x.o) o from unnest(p_ks) with ordinality x(k, o) where x.k ~ '^((tv|movie):\d{1,9}|t:[A-Za-z0-9_-]{1,60})$' group by x.k) z;
  insert into user_shelf_order(user_id, ks, at) values (u, a, now())
  on conflict (user_id) do update set ks = excluded.ks, at = now();
  return cardinality(a);
end $function$;
revoke all on function public.shelf_order_get(), public.shelf_order_put(text[]) from public, anon, authenticated;
grant execute on function public.shelf_order_get(), public.shelf_order_put(text[]) to authenticated;
