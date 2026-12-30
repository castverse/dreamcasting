-- 배우 공식 SNS(인스타그램, X). 공개 기록 두 곳 이상이 같은 계정을 가리킬 때만 화면에 나옴(12/30 David 승인). docs/rules/2026-12-30-actor-sns.md
create table if not exists public.people_social (
  person_id bigint not null references public.people(id) on delete cascade,
  net text not null check (net in ('ig','x')),
  handle text,
  src text[] not null default '{}',
  status text not null check (status in ('ok','hold','none','off')),   -- off: 사람이 내린 것
  why text,
  manual boolean not null default false,                                 -- 사람이 정한 줄은 자동 확인이 덮지 않음
  checked_at timestamptz not null default now(),
  primary key (person_id, net),
  check (handle is null or (net = 'ig' and handle ~ '^[A-Za-z0-9._]{1,30}$') or (net = 'x' and handle ~ '^[A-Za-z0-9_]{1,15}$'))
);
create index if not exists people_social_handle on public.people_social (net, lower(handle)) where status in ('ok','hold');
alter table public.people_social enable row level security;
revoke all on public.people_social from public, anon, authenticated;

-- 아직 안 본 사람 먼저(열린 후보, 원작 배우, 인기 순), 다음은 60일 지난 사람
create or replace function public.people_social_todo(n integer, p_ids bigint[] default null)
returns table(id bigint, tmdb_id integer, qid text)
language sql stable security definer set search_path to 'public' as $f$
  with cd as (select person_id from candidates where in_set and person_id is not null group by 1),
  og as (select orig_pid from roles where orig_pid is not null group by 1),
  ck as (select person_id, min(checked_at) at from people_social group by 1)
  select p.id, p.tmdb_id, p.qid from people p left join cd on cd.person_id = p.id left join og on og.orig_pid = p.id left join ck on ck.person_id = p.id
  where (p.tmdb_id is not null or p.qid is not null) and p.merged_into is null and not coalesce(p.blocked, false)
    and case when p_ids is not null then p.id = any(p_ids) else ck.at is null or ck.at < now() - interval '60 days' end
  order by (ck.at is null) desc, (cd.person_id is not null) desc, (og.orig_pid is not null) desc, ck.at, p.pop desc nulls last, p.id
  limit least(greatest(n, 1), 200)
$f$;

create or replace function public.people_social_put(rows jsonb)
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare k int;
begin
  insert into people_social as s (person_id, net, handle, src, status, why, checked_at)
  select (r->>'person_id')::bigint, r->>'net', nullif(r->>'handle', ''), array(select jsonb_array_elements_text(coalesce(r->'src', '[]'))), r->>'status', r->>'why', now()
  from jsonb_array_elements(rows) r
  on conflict (person_id, net) do update set
    handle = case when s.manual then s.handle else excluded.handle end, src = case when s.manual then s.src else excluded.src end,
    status = case when s.manual then s.status else excluded.status end, why = case when s.manual then s.why else excluded.why end, checked_at = now();
  get diagnostics k = row_count;
  -- 한 계정이 두 사람에게 붙으면(그룹, 소속사 계정, 동명이인) 둘 다 내림
  update people_social s set status = 'hold', why = 'shared'
   where s.status = 'ok' and not s.manual and exists (select 1 from people_social o where o.net = s.net and lower(o.handle) = lower(s.handle) and o.person_id <> s.person_id and (o.status = 'ok' or o.why = 'shared'));
  return k;
end $f$;
revoke all on function public.people_social_todo(integer, bigint[]) from public, anon, authenticated;
revoke all on function public.people_social_put(jsonb) from public, anon, authenticated;
grant execute on function public.people_social_todo(integer, bigint[]) to service_role;
grant execute on function public.people_social_put(jsonb) to service_role;
grant select on public.people_social to service_role;
