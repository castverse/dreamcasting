-- 12/1 덕심 배합표 1단계: 팬이 배우를 배역 태그 비율로 정의하고 이름을 붙임
-- 설계: 프로젝트 문서 dreamcasting/actor-take-design.md. 투표, 화력, 리그 점수에는 쓰지 않음(부스터 제외 결정)
-- 지우는 작업 없이 추가만 함

create table if not exists public.actor_take(
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  person_id bigint not null references public.people(id) on delete cascade,
  mix jsonb not null,
  title text check (title is null or char_length(title) <= 14),
  why text check (why is null or char_length(why) <= 80),
  likes int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, person_id)
);
create index if not exists actor_take_person_idx on public.actor_take(person_id);
create table if not exists public.actor_take_like(take_id bigint references public.actor_take(id) on delete cascade, user_id uuid references public.profiles(id) on delete cascade, primary key(take_id, user_id));
create table if not exists public.actor_take_report(take_id bigint references public.actor_take(id) on delete cascade, user_id uuid references public.profiles(id) on delete cascade, primary key(take_id, user_id));
alter table public.actor_take enable row level security;
alter table public.actor_take_like enable row level security;
alter table public.actor_take_report enable row level security;
create trigger text_guard before insert or update on public.actor_take for each row execute function text_guard('title', 'why');

-- 저장: 팬만, 태그 2~5개(role_tag_def에 있는 것), 5 단위, 합 100
create or replace function public.take_set(pid bigint, mx jsonb, ttl text, wy text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); k text; v int; s int := 0; n int := 0; id2 bigint;
begin
  if u is null or not exists(select 1 from profiles where id = u and nickname is not null) then raise exception '로그인 후 닉네임을 정해 주세요'; end if;
  if not exists(select 1 from fan_follows where user_id = u and person_id = pid) then raise exception '팬이 되면 배합표를 만들 수 있어요'; end if;
  if jsonb_typeof(mx) <> 'object' then raise exception '배합을 다시 골라 주세요'; end if;
  for k, v in select key, (value #>> '{}')::int from jsonb_each(mx) loop
    if not exists(select 1 from role_tag_def where id = k) then raise exception '없는 재료예요'; end if;
    if v < 5 or v > 100 or v % 5 <> 0 then raise exception '비율은 5%% 단위로 정해 주세요'; end if;
    s := s + v; n := n + 1;
  end loop;
  if n < 2 or n > 5 then raise exception '재료는 2~5개 골라 주세요'; end if;
  if s <> 100 then raise exception '비율 합이 100%%가 되어야 해요'; end if;
  ttl := nullif(btrim(coalesce(ttl, '')), ''); wy := nullif(btrim(coalesce(wy, '')), '');
  insert into actor_take(user_id, person_id, mix, title, why) values (u, pid, mx, ttl, wy)
  on conflict (user_id, person_id) do update set mix = excluded.mix, title = excluded.title, why = excluded.why, updated_at = now()
  returning id into id2;
  return jsonb_build_object('id', id2);
end $$;
revoke all on function public.take_set(bigint, jsonb, text, text) from public, anon;
grant execute on function public.take_set(bigint, jsonb, text, text) to authenticated;

-- 보기: 지금 팬인 사람의 배합표만. 내 배합표, 목록, 평균, 해석 이름 묶음, 파벌(가장 큰 재료)
create or replace function public.take_list(pid bigint, srt text default 'hot')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); nm text; r jsonb;
begin
  select name into nm from people where id = pid;
  if nm is null or exists(select 1 from likeness_optout where name = nm) then return jsonb_build_object('n', 0, 'list', '[]'::jsonb, 'avg', '[]'::jsonb, 'names', '[]'::jsonb, 'camps', '[]'::jsonb, 'mine', null); end if;
  with v as (
    select t.*, p.nickname from actor_take t join profiles p on p.id = t.user_id
    where t.person_id = pid and not t.hidden and exists(select 1 from fan_follows f where f.user_id = t.user_id and f.person_id = pid)
  ), n as (select count(*)::int c from v),
  av as (select e.key k, round(sum((e.value #>> '{}')::numeric) / greatest(1, (select c from n)))::int pct from v, jsonb_each(v.mix) e group by e.key),
  top as (select distinct on (v.id) v.id, e.key k from v, jsonb_each(v.mix) e order by v.id, (e.value #>> '{}')::int desc, e.key)
  select jsonb_build_object(
    'n', (select c from n),
    'mine', (select jsonb_build_object('id', id, 'mix', mix, 'title', title, 'why', why, 'likes', likes) from actor_take where user_id = me and person_id = pid),
    'list', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'nick', v.nickname, 'mix', v.mix, 'title', v.title, 'why', v.why, 'likes', v.likes, 'mine', v.user_id = me,
        'liked', me is not null and exists(select 1 from actor_take_like l where l.take_id = v.id and l.user_id = me))
        order by case when srt = 'new' then extract(epoch from v.updated_at) else v.likes end desc, v.updated_at desc) from (select * from v order by case when srt = 'new' then extract(epoch from updated_at) else likes end desc limit 50) v), '[]'),
    'avg', coalesce((select jsonb_agg(jsonb_build_object('id', av.k, 'l', d.label, 'pct', av.pct) order by av.pct desc) from av join role_tag_def d on d.id = av.k where av.pct > 0), '[]'),
    'names', coalesce((select jsonb_agg(x order by (x->>'n')::int desc, (x->>'likes')::int desc) from (
        select jsonb_build_object('title', min(title), 'n', count(*), 'likes', sum(likes)) x from v where title is not null group by lower(regexp_replace(title, '\s+', '', 'g')) order by count(*) desc, sum(likes) desc limit 10) q), '[]'),
    'camps', coalesce((select jsonb_agg(jsonb_build_object('id', top.k, 'l', d.label, 'n', c) order by c desc) from (select k, count(*) c from top group by k) top join role_tag_def d on d.id = top.k), '[]')
  ) into r;
  return r;
end $$;
grant execute on function public.take_list(bigint, text) to anon, authenticated;

create or replace function public.take_like(tid bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); au uuid; on2 boolean;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  select user_id into au from actor_take where id = tid and not hidden;
  if au is null then raise exception '배합표를 찾을 수 없어요'; end if;
  if au = u then raise exception '내 배합표에는 공감할 수 없어요'; end if;
  if exists(select 1 from actor_take_like where take_id = tid and user_id = u) then
    delete from actor_take_like where take_id = tid and user_id = u; update actor_take set likes = greatest(0, likes - 1) where id = tid; on2 := false;
  else
    insert into actor_take_like values (tid, u); update actor_take set likes = likes + 1 where id = tid; on2 := true;
  end if;
  return jsonb_build_object('on', on2, 'likes', (select likes from actor_take where id = tid));
end $$;
revoke all on function public.take_like(bigint) from public, anon;
grant execute on function public.take_like(bigint) to authenticated;

-- 신고 3건이면 숨김(팬 콘텐츠 기준과 같음)
create or replace function public.take_report(tid bigint)
returns void language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  insert into actor_take_report values (tid, u) on conflict do nothing;
  if found then update actor_take set reports = reports + 1, hidden = (reports + 1) >= 3 where id = tid; end if;
end $$;
revoke all on function public.take_report(bigint) from public, anon;
grant execute on function public.take_report(bigint) to authenticated;
