-- 270 (12/11 David): 캐스티가 찾은 새 후보 이유가 카드에서 잘리던 문제. 이유를 객관 근거 한 줄(fact)과 위트 한 줄(why)로 나눠 짧게 저장
-- buddy_addcands_put: fact(24자) 저장, why는 60자로. buddy_addcands_src: 이 시각 전 캐시(긴 이유)는 다시 만듦
CREATE OR REPLACE FUNCTION public.buddy_addcands_put(p_owner uuid, p_rid bigint, p_items jsonb, p_model text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare L jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('pid', pe.id, 'name', pe.name, 'fact', nullif(left(coalesce(e.value->>'fact',''), 24), ''), 'why', left(e.value->>'why', 60)) order by e.ordinality), '[]') into L
  from jsonb_array_elements(coalesce(p_items, '[]')) with ordinality e join cast_pool cp on cp.id = (e.value->>'id')::bigint join people pe on pe.id = cp.person_id
  where (e.value->>'id') ~ '^\d+$';
  L := (select coalesce(jsonb_agg(v), '[]') from (select v from jsonb_array_elements(L) v limit 5) z);
  insert into buddy_addcands(owner, role_id, items, model, at) values (p_owner, p_rid, L, p_model, now())
  on conflict (owner, role_id) do update set items = excluded.items, model = excluded.model, at = now();
  return L;
end $function$;

-- 캐시 기준 시각만 바꿈(서버 정의를 그대로 읽어 날짜만 교체)
do $$ declare d text; begin
  d := pg_get_functiondef('public.buddy_addcands_src'::regproc);
  d := replace(d, '2026-12-09 21:10:00+00', '2026-12-11 21:30:00+00');
  execute d;
end $$;
