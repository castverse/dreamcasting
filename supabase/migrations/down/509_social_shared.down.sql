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
