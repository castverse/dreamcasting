-- 146 해외 배우 DB 보강: 영문 이름(name_en)이 비었거나 한글로 잘못 들어간 배우를 TMDB 영문 이름으로 채움
create table if not exists public.people_en_tried (id bigint primary key, at timestamptz not null default now());
alter table public.people_en_tried enable row level security;
create or replace function public.people_en_todo(lim int default 400) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'tmdb_id', tmdb_id)), '[]'::jsonb) from (
    select id, tmdb_id from people where tmdb_id is not null and acted and (name_en is null or name_en !~ '^[A-Za-z]')
      and not exists (select 1 from people_en_tried t where t.id = people.id)
    order by pop desc nulls last limit least(greatest(lim, 1), 600)) q
$$;
create or replace function public.people_en_set(rows jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; n int := 0;
begin
  for r in select * from jsonb_array_elements(coalesce(rows, '[]'::jsonb)) loop
    insert into people_en_tried(id) values ((r->>'id')::bigint) on conflict (id) do update set at = now();
    if coalesce(r->>'en', '') = '' then continue; end if;
    update people set name_en = r->>'en',
      aliases = (select array(select distinct x from unnest(coalesce(aliases, '{}') || array(select jsonb_array_elements_text(coalesce(r->'aka', '[]'::jsonb)))) x where x <> ''))
    where id = (r->>'id')::bigint;
    update cast_pool set name_en = r->>'en' where tmdb_id = (r->>'tmdb_id')::bigint and (name_en is null or name_en !~ '^[A-Za-z]');
    n := n + 1;
  end loop;
  return jsonb_build_object('set', n, 'left', (select count(*) from people where tmdb_id is not null and acted and (name_en is null or name_en !~ '^[A-Za-z]') and not exists (select 1 from people_en_tried t where t.id = people.id)));
end $$;
revoke execute on function public.people_en_todo(int) from public, anon, authenticated;
revoke execute on function public.people_en_set(jsonb) from public, anon, authenticated;
