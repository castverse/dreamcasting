-- 436 보물지도: 가운데 배우를 끌어서 바꿀 때 화면에 남은 배우와의 관계도 함께(12/22 PT David "애플 워치 격자보기처럼", "모든 배우의 다른 모든 배우에 대한 관계도")
-- p_keep 첫 번째는 방금 전 가운데 배우, 두 번째는 그 사이를 이어 준 배우. 이어져 있으면 반드시 남김
drop function if exists public.amap_net(bigint);
create or replace function public.amap_net(p_center bigint, p_keep bigint[] default '{}') returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare v_h bigint[]; v_1 bigint[]; v_2 bigint[] := '{}'; v_near bigint[]; f bigint; v_t bigint[]; v_k int;
begin
  perform api_quota_hit('amap_net', 300, 500);
  v_h := _amap_hid();
  if p_center = any(v_h) or not exists (select 1 from amap_node where person_id = p_center) then return jsonb_build_object('none', true); end if;
  select array_agg(b order by mj desc, s desc) into v_1 from (select b, s, mj from (select b, s, mj, row_number() over (partition by w order by mj desc, s desc) k from amap_e where a = p_center and b <> all(v_h)) q where k <= 3 order by mj desc, s desc limit 10) z;
  if v_1 is null then return jsonb_build_object('none', true); end if;
  -- 방금 전 가운데 배우와 그 사이를 이어 준 배우만, 함께한 작품이 있으면 1단계로 남김(움직여도 이어져 보이게). 그 밖의 번호는 보지 않음
  p_keep := coalesce(p_keep[1:2], '{}');
  if cardinality(p_keep) > 0 then
    select v_1 || coalesce(array_agg(b), '{}') into v_1 from (select b from amap_e where a = p_center and b = any(p_keep) and b <> all(v_1) and b <> all(v_h) order by mj desc, s desc limit 2) z;
  end if;
  select array_agg(b) || p_center into v_near from amap_e where a = p_center;
  -- 두 단계를 건너왔으면 방금 전 가운데 배우를 2단계로 남김
  if cardinality(p_keep) > 0 and p_keep[1] <> all(v_near) and p_keep[1] <> all(v_h) and exists (select 1 from amap_e where a = p_keep[1] and mj and b = any(v_1)) then v_2 := p_keep[1:1]; end if;
  for v_k in 1 .. 2 loop
    foreach f in array v_1 loop
      exit when cardinality(v_2) >= 20;
      select array[b] into v_t from amap_e where a = f and mj and b <> all(v_near) and b <> all(v_2) and b <> all(v_h) order by s desc limit 1;
      if found then v_2 := v_2 || v_t; end if;
    end loop;
  end loop;
  return jsonb_build_object(
    'n', (select jsonb_agg(jsonb_build_array(n.person_id, n.name, n.photo, q.d) order by q.d, q.o) from (select p_center id, 0 d, 0::bigint o union all select e, 1, o from unnest(v_1) with ordinality u(e, o) union all select e, 2, o from unnest(v_2) with ordinality u(e, o)) q join amap_node n on n.person_id = q.id),
    'l', (select coalesce(jsonb_agg(jsonb_build_array(t.a, t.b, k.title, case when t.s >= .42 then 3 when t.s >= .28 then 2 else 1 end)), '[]') from amap_tie t join work k on k.id = t.w
      where t.a = any(p_center || v_1 || v_2) and t.b = any(p_center || v_1 || v_2) and (t.mj or p_center in (t.a, t.b))));
end $$;
revoke execute on function public.amap_net(bigint, bigint[]) from public;
grant execute on function public.amap_net(bigint, bigint[]) to anon, authenticated;
