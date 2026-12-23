-- 450 리그 "재회 선"(12/23 David 결정: 선과 지도 먼저, 점수는 1월 24일 PT 라운드부터). 규칙 docs/rules/2026-12-23-league-reunion.md
-- 점수에는 아직 아무 영향이 없음. 관계는 보물지도(amap_tie)를 그대로 쓰고 굵기 1~3단계와 작품 이름만 돌려줌(점수, 순위는 보내지 않음)

-- 내 팀 배우 사이의 선. 굵기 0은 함께 나왔지만 둘 다 주요 배역인 작품은 없는 사이(점선)
create or replace function public.fl_ties() returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); v bigint[];
begin
  if u is null then return null; end if;
  perform api_quota_hit('fl_ties', 400, 400);
  select coalesce(array_agg(person_id), '{}') into v from fl_pick where round = r and user_id = u and dropped_at is null and _amap_ok(person_id);
  return jsonb_build_object('on', to_jsonb(v),
    'l', (select coalesce(jsonb_agg(jsonb_build_array(t.a, t.b, case when not t.mj then 0 when t.s >= .42 then 3 when t.s >= .28 then 2 else 1 end, k.title) order by t.mj desc, t.s desc), '[]')
      from amap_tie t join work k on k.id = t.w where t.a = any(v) and t.b = any(v)));
end $$;

-- 화면에 보이는 배우들(40명까지)의 영입 비용과, 내 팀 배우와 둘 다 주요 배역으로 함께한 작품. 비용이 null이면 지금 영입할 수 없는 배우
create or replace function public.fl_reunion(p_ids bigint[]) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); v bigint[];
begin
  if u is null then return null; end if;
  perform api_quota_hit('fl_reunion', 800, 800);
  p_ids := coalesce(p_ids[1:40], '{}');
  select coalesce(array_agg(person_id), '{}') into v from fl_pick where round = r and user_id = u and dropped_at is null and _amap_ok(person_id);
  return (select coalesce(jsonb_object_agg(i.id, jsonb_build_object(
      'c', (select f.cost from fl_price f join people p on p.id = f.person_id where f.round = r and f.person_id = i.id and not coalesce(p.blocked, false) and p.died is null and fl_eligible(i.id)),
      't', case when _amap_ok(i.id) then (select coalesce(jsonb_agg(jsonb_build_array(e.b, case when e.s >= .42 then 3 when e.s >= .28 then 2 else 1 end, k.title) order by e.s desc), '[]') from amap_e e join work k on k.id = e.w where e.a = i.id and e.b = any(v) and e.mj) else '[]' end)), '{}')
    from (select distinct unnest(p_ids) id) i where i.id is not null);
end $$;

-- 지도에서 바로 모시기: 한 자리를 비우고 새 배우를 모심. 영입이 막히면(예산, 주 한 명) 비우기도 함께 되돌아감
create or replace function public.fl_swap(p_out bigint, p_in bigint) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
begin
  if p_out is null or p_in is null or p_out = p_in then raise exception '바꿀 배우를 다시 골라 주세요'; end if;
  perform fl_drop(p_out);
  return fl_add(p_in);
end $$;

revoke execute on function public.fl_ties(), public.fl_reunion(bigint[]), public.fl_swap(bigint, bigint) from public, anon;
grant execute on function public.fl_ties(), public.fl_reunion(bigint[]), public.fl_swap(bigint, bigint) to authenticated;
