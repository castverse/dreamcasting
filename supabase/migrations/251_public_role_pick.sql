-- 12/10 David: 로그인 전에도 캐스티 추천 맛보기. 배역 분석 카드(role_card)에서 AI 호출 없이 공통 추천 1명과 이유를 고름(원작 이미지와 가까움, 비슷한 배역 있음, 결 태그 수 순)
create or replace function public.public_role_pick(rids bigint[]) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select distinct on (rc.role_id) jsonb_build_object('rid', rc.role_id, 'cid', c.id, 'pick', c.name,
      'why', btrim(coalesce(e->>'line', '')) || case when e->'similar'->>'work' is not null then '. 《' || (e->'similar'->>'work') || '》 ' || coalesce(e->'similar'->>'ch', '') || ' 역과 결이 닮았어요' else '' end,
      'tags', coalesce(e->'tags', '[]'::jsonb), 'summary', rc.card->>'summary') x
    from role_card rc
    cross join lateral jsonb_array_elements(coalesce(rc.card->'cands', '[]'::jsonb)) with ordinality t(e, o)
    join candidates c on c.id = (e->>'id')::bigint and c.role_id = rc.role_id and (c.in_set or c.pick = 'seed')
    join roles r on r.id = rc.role_id
    where rc.role_id = any(coalesce(rids, '{}')) and r.stage in ('dream','rumor') and coalesce(e->>'line', '') <> ''
    order by rc.role_id,
      case e->>'orig_gap' when '가까움' then 3 when '보통' then 2 else 1 end desc,
      (e->'similar'->>'work' is not null) desc,
      jsonb_array_length(coalesce(e->'tags', '[]'::jsonb)) desc, o) z
$$;
grant execute on function public.public_role_pick(bigint[]) to anon, authenticated;
