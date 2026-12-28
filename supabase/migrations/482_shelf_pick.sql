-- 482 내 도감 책 고르기(12/28 David: "유저가 작품 중 자유롭게 취사선택 및 삭제할 수 있는 기능")
-- user_shelf: off true는 책장에서 뺀 책(표와 별점은 그대로), false는 직접 꽂은 책. arc_mine은 그대로 두고 화면이 둘을 합침(src/live_shelf_pick.js)
-- shelf_mine: 회원은 자기 줄, 비로그인은 기기에 적어 둔 번호의 작품 정보만(공개 자료, T0/T1). 되돌리기 down/482_shelf_pick.down.sql
create table if not exists public.user_shelf (
  user_id uuid not null references auth.users(id) on delete cascade,
  k text not null check (char_length(k) <= 80),
  off boolean not null default false,
  at timestamptz not null default now(),
  primary key (user_id, k));
alter table public.user_shelf enable row level security;
revoke all on public.user_shelf from public, anon, authenticated;

create or replace function public.shelf_mine(p_ks text[] default '{}'::text[])
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); r jsonb;
begin
  if u is null and coalesce(cardinality(p_ks), 0) = 0 then return '[]'::jsonb; end if;
  perform api_quota_hit('shelf_mine', 1500, 4000);
  with l as (select s.k, s.off, s.at from user_shelf s where s.user_id = u
      union all select x.k, null::boolean, now() - x.o * interval '1 millisecond' from unnest(p_ks[1:300]) with ordinality x(k, o) where u is null and char_length(x.k) <= 80),
  b as (select l.k, l.off, l.at, coalesce(i.title, t.title) t, coalesce(i.year::text, t.work->>'year') y, coalesce(i.poster, t.work->>'poster') p, t.id tid from l left join ip_work i on i.key = l.k
      left join lateral (select x.id, x.title, x.work from topics x where i.key is null and (l.k = 't:' || x.id or topic_tmdb_key(x.work) = l.k) and coalesce(x.opens_at, now()) <= now() and coalesce(x.auto->>'status','approved') = 'approved'
        order by x.closed_at is null desc, x.id limit 1) t on true)
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('k', k, 'off', off, 'tid', tid, 't', t, 'y', y, 'p', p, 'at', case when u is not null then extract(epoch from at)::bigint end,
      'f', (select jsonb_strip_nulls(jsonb_build_object('x',f.x,'y',f.y,'w',f.w,'c',f.c,'r',f.r)) from poster_face f where f.path = regexp_replace(b.p, '^.*/', '')))) order by at desc, k), '[]'::jsonb) into r from b where t is not null or u is not null;
  return r;
end $function$;

-- p: {"tv:123": 0, "movie:45": 1} 0 꽂기, 1 빼기. 게스트가 로그인하면 기기 기록도 이 함수로 한 번에 올림(p_keep: 계정에 이미 있는 줄은 그대로)
create or replace function public.shelf_put(p jsonb, p_keep boolean default false)
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); n int;
begin
  if u is null then raise exception 'login_required'; end if;
  if p is null or jsonb_typeof(p) <> 'object' then return 0; end if;
  if (select count(*) from jsonb_object_keys(p)) > 300 then raise exception '한 번에 300권까지예요'; end if;
  if (select count(*) from (select k from user_shelf where user_id = u union select jsonb_object_keys(p)) z) > 1000 then raise exception '책장에는 1000권까지 기록할 수 있어요'; end if;
  insert into user_shelf(user_id, k, off, at)
    select u, e.key, e.value = '1'::jsonb, now() from jsonb_each(p) e
     where char_length(e.key) <= 80 and e.value in ('0'::jsonb, '1'::jsonb)
       and (exists (select 1 from ip_work i where i.key = e.key) or exists (select 1 from topics t where e.key = 't:' || t.id)
         or exists (select 1 from work_scores w where w.user_id = u and w.media || ':' || w.tmdb_id = e.key)
         or exists (select 1 from topics t where topic_tmdb_key(t.work) = e.key))
  on conflict (user_id, k) do update set off = excluded.off where not p_keep; -- at은 처음 꽂은 때 그대로(뺐다가 다시 꽂아도 자리가 바뀌지 않게)
  get diagnostics n = row_count;
  return n;
end $function$;
revoke all on function public.shelf_mine(text[]), public.shelf_put(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.shelf_mine(text[]) to anon, authenticated;
grant execute on function public.shelf_put(jsonb, boolean) to authenticated;

-- arc_mine 책마다 날짜(at)를 더함: 직접 꽂은 책과 섞어 새것부터 놓으려고. 비로그인은 부를 때마다 달라지므로 주지 않음. 서버에 지금 있는 정의에서 한 곳만 바꿈
do $do$
declare s text := pg_get_functiondef('public.arc_mine(bigint[],bigint[])'::regprocedure); m text := '''q'',q,''f'',(select';
begin
  if position('''at'',case when auth.uid()' in s) > 0 then return; end if;
  if position(m in s) = 0 then raise exception 'arc_mine 표시를 찾지 못함'; end if;
  execute replace(s, m, '''q'',q,''at'',case when auth.uid() is not null then extract(epoch from at)::bigint end,''f'',(select');
end $do$;
