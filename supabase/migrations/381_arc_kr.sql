-- 381 한국 작품 도감 보강 스위치(12/22 David). Edge Function krlist sync가 작품을 넣으려면 켜져 있어야 함(처음엔 꺼짐)
insert into app_config(k, v) values ('arc_kr', '{"on":false}') on conflict (k) do nothing;

-- 작품과 출연진을 한 번에 넣음. 이미 있는 작품은 건드리지 않고, 새로 들어간 작품의 출연진만 넣음. 서버 전용
create or replace function public.arc_kr_put(p_works jsonb, p_cast jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ks text[]; n int;
begin
  if coalesce((select v->'on' = 'true'::jsonb from app_config where k = 'arc_kr'), false) is not true then raise exception 'arc_kr off'; end if;
  with i as (
    insert into ip_work(key, grp, title, title_en, year, lang, countries, genres, pop, poster, updated_at)
    select key, array['kr_arc'], title, title_en, year, lang, countries, genres, pop, poster, now()
      from jsonb_to_recordset(p_works) as x(key text, title text, title_en text, year int, lang text, countries text[], genres text[], pop numeric, poster text)
      where exists (select 1 from jsonb_array_elements(p_cast) c where c->>'key' = x.key)
    on conflict (key) do nothing returning key)
  select coalesce(array_agg(key), '{}') into ks from i;
  insert into ip_cast(key, tmdb_person, name, character, ord, gender, profile)
    select key, tmdb_person, name, coalesce(character, ''), ord, gender, profile
      from jsonb_to_recordset(p_cast) as c(key text, tmdb_person int, name text, character text, ord int, gender smallint, profile text)
      where key = any(ks)
    on conflict do nothing;
  get diagnostics n = row_count;
  return jsonb_build_object('works', cardinality(ks), 'cast', n);
end $$;
revoke all on function public.arc_kr_put(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.arc_kr_put(jsonb, jsonb) to service_role;
