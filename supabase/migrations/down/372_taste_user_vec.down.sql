-- 372 되돌리기: taste_neighbors를 328 정의로, 뷰 두 개와 catalog 두 줄 제거(새로 만든 것만, 다른 데이터는 건드리지 않음)
delete from mart.catalog where name in ('attr_coverage', 'taste_community_pref');
drop view if exists mart.taste_community_pref;
drop view if exists mart.attr_coverage;

create or replace function public.taste_neighbors(p_entity text, p_id text, p_k integer default 10, p_space text default 'attr_v1'::text, p_target text default null::text)
returns table(entity text, entity_id text, dist double precision, n_support integer)
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare q vector;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  if not coalesce((select (c.v->>'on')::boolean from app_config c where c.k = 'taste_vec'), false) then return; end if;
  select e.vec into q from entity_vec e where e.entity = p_entity and e.entity_id = p_id and e.space = p_space and not e.hidden;
  if q is null then return; end if;
  perform set_config('hnsw.ef_search', greatest(40, least(coalesce(p_k, 10), 100) * 10)::text, true);
  if p_space = 'attr_v1' then
    return query
      select e.entity, e.entity_id, (e.vec::vector(4) <=> q::vector(4))::double precision, e.n_support
        from entity_vec e
       where e.space = 'attr_v1' and not e.hidden
         and not (e.entity = p_entity and e.entity_id = p_id)
         and (p_target is null or e.entity = p_target)
       order by e.vec::vector(4) <=> q::vector(4)
       limit greatest(1, least(coalesce(p_k, 10), 100));
  else
    return query
      select e.entity, e.entity_id, (e.vec <=> q)::double precision, e.n_support
        from entity_vec e
       where e.space = p_space and not e.hidden
         and not (e.entity = p_entity and e.entity_id = p_id)
         and (p_target is null or e.entity = p_target)
       order by e.vec <=> q
       limit greatest(1, least(coalesce(p_k, 10), 100));
  end if;
end $function$;
revoke execute on function public.taste_neighbors(text, text, integer, text, text) from public, anon, authenticated;
comment on function public.taste_neighbors(text, text, integer, text, text) is null;
