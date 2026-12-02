-- 12/2 hype_get: 화면 이름("황인엽 (Hwang In-youp)")과 DB 이름 형식이 달라도 찾게(괄호 앞 이름으로 한 번 더)
create or replace function public.hype_get(names text[] default '{}', keys text[] default '{}')
returns jsonb language sql stable security definer set search_path = public as $$
  with p as (
    select n nm, coalesce(
      (select id from people where name = n and not coalesce(blocked, false) order by pop desc nulls last limit 1),
      (select id from people x, (select regexp_replace(n, '\s*\(.*\)$', '') b, substring(n from '\(([^()]+)\)\s*$') i) v
        where (x.name like v.b || '%' or (v.i is not null and x.name like v.i || '%'))
          and (regexp_replace(x.name, '\s*\(.*\)$', '') in (v.b, coalesce(v.i, '')) or substring(x.name from '\(([^()]+)\)\s*$') in (v.b, coalesce(v.i, '')))
          and not coalesce(x.blocked, false) order by x.pop desc nulls last limit 1)) pid
    from unnest(coalesce(names, '{}')) n limit 60
  ), ph as (
    select p.nm, h.idx, h.day, h.parts,
      (select h2.idx from hype_day h2 where h2.kind = 'p' and h2.ref = p.pid::text and h2.day <= h.day - 7 order by h2.day desc limit 1) old
    from p join lateral (select * from hype_day h where h.kind = 'p' and h.ref = p.pid::text order by day desc limit 1) h on true
  ), wh as (
    select k, h.idx, h.day, h.parts,
      (select h2.idx from hype_day h2 where h2.kind = 'w' and h2.ref = k and h2.day <= h.day - 7 order by h2.day desc limit 1) old
    from unnest(coalesce(keys, '{}')) k join lateral (select * from hype_day h where h.kind = 'w' and h.ref = k order by day desc limit 1) h on true
  )
  select jsonb_build_object(
    'p', coalesce((select jsonb_object_agg(nm, jsonb_build_object('i', idx, 'd', case when old is not null then round(idx - old, 1) end, 'day', day, 'parts', parts)) from ph), '{}'::jsonb),
    'w', coalesce((select jsonb_object_agg(k, jsonb_build_object('i', idx, 'd', case when old is not null then round(idx - old, 1) end, 'day', day, 'parts', parts)) from wh), '{}'::jsonb))
$$;
