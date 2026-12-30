-- 배우 SNS: 같은 배우가 두 줄로 등록된 경우까지 숨기던 것을 고침 (docs/rules/2026-12-30-actor-sns.md)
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
  -- 한 계정이 서로 다른 두 배우(TMDB 번호가 다름)에게 붙으면 둘 다 내림. 이름 표기만 다른 겹친 줄이면 TMDB가 그 계정을 적어 둔 줄만 남김
  update people_social s set status = 'hold', why = 'shared'
    from people p
   where p.id = s.person_id and s.status = 'ok' and not s.manual and exists (
     select 1 from people_social o join people q on q.id = o.person_id
      where o.net = s.net and lower(o.handle) = lower(s.handle) and o.person_id <> s.person_id and (o.status = 'ok' or o.why = 'shared')
        and (p.tmdb_id is null or not ('tmdb' = any(s.src)) or (q.tmdb_id is not null and q.tmdb_id <> p.tmdb_id)));
  return k;
end $f$;

-- 겹친 줄 때문에 잘못 내려간 계정 되살리기
update people_social s set status = 'ok', why = null
  from people p
 where p.id = s.person_id and s.why = 'shared' and not s.manual and p.tmdb_id is not null and 'tmdb' = any(s.src)
   and not exists (select 1 from people_social o join people q on q.id = o.person_id
     where o.net = s.net and lower(o.handle) = lower(s.handle) and o.person_id <> s.person_id and q.tmdb_id is not null and q.tmdb_id <> p.tmdb_id);
