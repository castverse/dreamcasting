-- 451 보물지도 리그 모드(12/23 David 결정). amap_net과 같은 그림이지만 내 팀 배우와 지금 영입할 수 있는 배우를 먼저 놓고, 영입 비용(c)과 내 팀 배우와의 작품(t)을 함께 줌
-- 하루 상한은 amap_net과 한 통. amap_net(436, 437)의 규칙을 고치면 여기도 함께 고칠 것
create or replace function public.fl_amap(p_center bigint, p_keep bigint[] default '{}') returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); r int := fl_round(); v_h bigint[]; v_m bigint[]; v_t bigint[]; v_1 bigint[]; v_2 bigint[] := '{}'; v_near bigint[]; f bigint; x bigint; v_k int; v_all bigint[];
begin
  if u is null then return null; end if;
  perform api_quota_hit('amap_net', 600, 1500);
  v_h := _amap_hid();
  if p_center = any(v_h) or not exists (select 1 from amap_node where person_id = p_center) then return jsonb_build_object('none', true); end if;
  select coalesce(array_agg(f1.person_id), '{}') into v_m from fl_price f1 join people p on p.id = f1.person_id
    where f1.round = r and not coalesce(p.blocked, false) and p.died is null and f1.person_id <> all(v_h)
      and f1.person_id in (select c.person_id from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
        where c.kind = 'actor' and coalesce(c.in_set, true) and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()));
  select coalesce(array_agg(person_id), '{}') into v_t from fl_pick where round = r and user_id = u and dropped_at is null;
  select array_agg(b order by n) into v_1 from (
    select b, row_number() over (order by b = any(v_t) desc, b = any(v_m) desc, mj desc, s desc) n
    from (select b, s, mj, row_number() over (partition by w order by b = any(v_t) desc, b = any(v_m) desc, mj desc, s desc) k from amap_e where a = p_center and b <> all(v_h)) q
    where k <= 3 order by n limit 10) z;
  if v_1 is null then return jsonb_build_object('none', true); end if;
  p_keep := coalesce(p_keep[1:2], '{}');
  if cardinality(p_keep) > 0 then
    select v_1 || coalesce(array_agg(b), '{}') into v_1 from (select b from amap_e where a = p_center and b = any(p_keep) and b <> all(v_1) and b <> all(v_h) order by mj desc, s desc limit 2) z;
  end if;
  select array_agg(b) || p_center into v_near from amap_e where a = p_center;
  if cardinality(p_keep) > 0 and p_keep[1] <> all(v_near) and p_keep[1] <> all(v_h) and exists (select 1 from amap_e where a = p_keep[1] and mj and b = any(v_1)) then v_2 := p_keep[1:1]; end if;
  for v_k in 1 .. 2 loop
    foreach f in array v_1 loop
      exit when cardinality(v_2) >= 20;
      select b into x from amap_e where a = f and mj and b <> all(v_near) and b <> all(v_2) and b <> all(v_h) order by b = any(v_t) desc, b = any(v_m) desc, s desc limit 1;
      if found then v_2 := v_2 || x; end if;
    end loop;
  end loop;
  v_all := p_center || v_1 || v_2;
  return jsonb_build_object(
    'n', (select jsonb_agg(jsonb_build_array(n.person_id, n.name, n.photo, q.d) order by q.d, q.o) from (select p_center id, 0 d, 0::bigint o union all select e, 1, o from unnest(v_1) with ordinality w(e, o) union all select e, 2, o from unnest(v_2) with ordinality w(e, o)) q join amap_node n on n.person_id = q.id),
    'l', (select coalesce(jsonb_agg(jsonb_build_array(t.a, t.b, k.title, case when t.s >= .42 then 3 when t.s >= .28 then 2 else 1 end)), '[]') from amap_tie t join work k on k.id = t.w
      where t.a = any(v_all) and t.b = any(v_all) and (t.mj or p_center in (t.a, t.b))),
    'c', (select coalesce(jsonb_object_agg(f2.person_id, f2.cost), '{}') from fl_price f2 where f2.round = r and f2.person_id = any(v_all) and f2.person_id = any(v_m)),
    't', (select coalesce(jsonb_object_agg(z.a, z.j), '{}') from (select e.a, jsonb_agg(jsonb_build_array(e.b, case when e.s >= .42 then 3 when e.s >= .28 then 2 else 1 end, k.title) order by e.s desc) j
      from amap_e e join work k on k.id = e.w where e.a = any(v_all) and e.b = any(v_t) and e.b <> all(v_h) and e.mj group by e.a) z));
end $$;
revoke execute on function public.fl_amap(bigint, bigint[]) from public, anon;
grant execute on function public.fl_amap(bigint, bigint[]) to authenticated;
