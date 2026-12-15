-- 327 앵커 동선(12/14 David): 내 최애(배우, 작품) 보관과 "이 캐스팅이면 볼래요"
-- 내 최애: 게스트는 기기(localStorage dc_fav), 계정은 user_fav. 배우 팬 등록(fan_follows)도 내 최애로 함께 보여 줌
create table if not exists public.user_fav(
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('a','w')),
  ref text not null,
  label text,
  pinned boolean not null default false,
  at timestamptz not null default now(),
  primary key(user_id, kind, ref)
);
alter table public.user_fav enable row level security;

create or replace function public.fav_list()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x.pinned desc, x.at desc), '[]'::jsonb) from (
    select f.kind k, f.ref, f.label, f.pinned, f.at from user_fav f where f.user_id = auth.uid()
    union all
    select 'a', ff.person_id::text, p.name, false, ff.created_at
    from fan_follows ff join people p on p.id = ff.person_id
    where ff.user_id = auth.uid()
      and not exists (select 1 from user_fav f2 where f2.user_id = auth.uid() and f2.kind = 'a' and f2.ref = ff.person_id::text)
    limit 40
  ) x;
$$;

create or replace function public.fav_set(p_kind text, p_ref text, p_label text default null, p_on boolean default true, p_pin boolean default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요해요'; end if;
  if p_kind not in ('a','w') or p_ref is null or char_length(p_ref) > 60 then return false; end if;
  if not p_on then
    delete from user_fav where user_id = auth.uid() and kind = p_kind and ref = p_ref;
    return false;
  end if;
  if (select count(*) from user_fav where user_id = auth.uid()) >= 60 then return false; end if;
  insert into user_fav(user_id, kind, ref, label, pinned, at)
  values (auth.uid(), p_kind, p_ref, left(p_label, 80), coalesce(p_pin, false), now())
  on conflict (user_id, kind, ref) do update
    set at = now(), label = coalesce(excluded.label, user_fav.label),
        pinned = coalesce(p_pin, user_fav.pinned);
  return true;
end $$;

-- 이 캐스팅이면 볼래요: 판(작품)과 그때 내가 고른 배역별 배우(picks: {배역id: 후보id})
create table if not exists public.watch_want(
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete cascade,
  sid text,
  topic_id text not null,
  picks jsonb,
  at timestamptz not null default now()
);
create unique index if not exists watch_want_one on public.watch_want(coalesce(user_id::text, sid), topic_id);
alter table public.watch_want enable row level security;

create or replace function public.watch_want_set(p_tid text, p_sid text default null, p_picks jsonb default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare who text := coalesce(auth.uid()::text, p_sid);
begin
  if who is null or char_length(who) < 8 or p_tid is null then return false; end if;
  if not exists (select 1 from topics where id = p_tid) then return false; end if;
  if (select count(*) from watch_want where coalesce(user_id::text, sid) = who and at > now() - interval '1 day') >= 60 then return false; end if;
  insert into watch_want(user_id, sid, topic_id, picks)
  values (auth.uid(), case when auth.uid() is null then p_sid end, p_tid,
          case when jsonb_typeof(p_picks) = 'object' and char_length(p_picks::text) < 2000 then p_picks end)
  on conflict ((coalesce(user_id::text, sid)), topic_id) do update set picks = coalesce(excluded.picks, watch_want.picks), at = now();
  return true;
end $$;

grant execute on function public.fav_list() to authenticated;
grant execute on function public.fav_set(text,text,text,boolean,boolean) to authenticated;
grant execute on function public.watch_want_set(text,text,jsonb) to anon, authenticated;
revoke execute on function public.fav_list() from anon;
revoke execute on function public.fav_set(text,text,text,boolean,boolean) from anon;

-- 게스트 기록 지우기에 볼래요 기록도 포함
create or replace function public.guest_forget(p_sid text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare n1 int; n2 int;
begin
  if p_sid is null or char_length(p_sid) not between 8 and 40 then return null; end if;
  delete from dna_result where sid = p_sid and user_id is null; get diagnostics n1 = row_count;
  delete from ux_events where sid = p_sid and user_id is null; get diagnostics n2 = row_count;
  delete from device_link where sid = p_sid and user_id is null;
  delete from watch_want where sid = p_sid and user_id is null;
  return jsonb_build_object('dna', n1, 'events', n2);
end $function$;

-- 데이터 상품: 캐스팅별 시청 의향(사람 단위, 테스트와 QA 제외)
create or replace view mart.watch_want_weekly as
  select date_trunc('week', w.at)::date week, w.topic_id, t.title, t.cat, t.work->>'tmdb_id' tmdb_id,
         count(*) people, count(*) filter (where w.picks is not null) with_picks
  from public.watch_want w join public.topics t on t.id = w.topic_id
  left join public.profiles pr on pr.id = w.user_id
  where coalesce(w.sid, '') not like 'qa\_%' and pr.test_tag is null
  group by 1, 2, 3, 4, 5;
insert into mart.catalog(name, title, grain, measures, k_col, note)
select 'watch_want_weekly', '캐스팅별 시청 의향', '주 x 판', 'people, with_picks', 'people',
        '판 결과 화면 "이 캐스팅이면 볼래요" 한 번 탭(327). picks에 그때 고른 배역별 배우가 있어 배우 조합별 시청 의향으로 세분 가능'
where not exists (select 1 from mart.catalog where name = 'watch_want_weekly');
