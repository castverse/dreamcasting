-- 378 배우로 시작한 첫 덱: 그 배우가 후보인 판 다음에 같은 권역 배우가 후보인 판을 먼저 잇는다(12/21 David).
-- 전에는 모자란 자리를 화제 순으로 채워 박보검을 골라도 세 번째 판부터 미국판, 실화 판이 나왔음.
-- 스위치 app_config deck_near(꺼진 채 배포). 꺼져 있거나 배우 경로가 아니면 예전과 같은 결과(p_lim 6에서 7개를 주던 것만 6개로).
-- 함께: role_open을 배역마다 부르던 것(1,232개, 한 번에 0.17초씩 서너 번)을 같은 조건으로 풀어 씀. 결과는 같음.
-- 이 조건은 topic_open과 같아야 하므로 topic_open을 고칠 때 함께 고칠 것. 이 부분의 문제는 스위치가 아니라 down으로 되돌림
insert into app_config(k, v) values ('deck_near', '{"on":false}') on conflict (k) do nothing;

CREATE OR REPLACE FUNCTION public.first_deck(p_kind text, p_key text DEFAULT NULL::text, p_done bigint[] DEFAULT '{}'::bigint[], p_prof jsonb DEFAULT NULL::jsonb, p_lim integer DEFAULT 8)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_lim int := greatest(3, least(coalesce(p_lim, 8), 10));
  v_ord int[];
  v_rows jsonb := '[]'::jsonb;
  v_path jsonb; v_x jsonb; v_all jsonb; r jsonb; i int := 0; v_ax int; v_c bigint[]; v_anchor bigint;
  v_pid bigint := case when p_kind = 'a' and p_key ~ '^\d+$' then p_key::bigint end;
  v_tmdb text; v_gen jsonb; v_cat text;
  v_reg text; v_near boolean := false; v_n jsonb;
begin
  if v_pid is not null and coalesce((select v->'on' = 'true'::jsonb from app_config where k = 'deck_near'), false) then
    select region into v_reg from people where id = v_pid;
    v_near := v_reg is not null;
  end if;
  select array_agg(k order by u desc, k) into v_ord from (
    select k, coalesce((p_prof->'u'->>(k))::real, 1 - k * 0.01) u from generate_series(0,5) k) z;
  if p_kind = 'w' then select t.work->>'tmdb', t.work->'genres', t.cat into v_tmdb, v_gen, v_cat from topics t where t.id = p_key; end if;

  with o as materialized (
    select r.id rid, r.topic_id tid, r.rtype, r.pos, t.cat, t.work->'genres' gen, t.work->>'tmdb' tmdb, coalesce(t.buzz, 0) buzz
    from roles r join topics t on t.id = r.topic_id
    where r.slot is not null and r.stage in ('dream','rumor') and (t.closed_at is null and t.opens_at <= now() and now() < t.closes_at)
      and not (r.id = any(coalesce(p_done, '{}')))
      and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4),
  heat as (select r2.topic_id, count(*) n from votes v join roles r2 on r2.id = v.role_id where v.created_at > now() - interval '30 days' group by 1),
  sc as (
    select o.*, coalesce(h.n,0) + o.buzz * 0.2 + (abs(hashtext(o.tid || o.rid::text || current_date::text)) % 30) hk,
      case
        when p_kind = 'a' and exists (select 1 from candidates c where c.role_id = o.rid and c.in_set and c.person_id = v_pid) then 'a'
        when p_kind = 'w' and o.tid = p_key then 'w'
        when p_kind = 'w' and v_tmdb is not null and o.tmdb = v_tmdb then 'w2'
        when p_kind = 'w' and o.cat = v_cat and o.gen ?| array(select jsonb_array_elements_text(coalesce(v_gen,'[]'))) then 'g'
        when p_kind = 'r' and o.rtype = p_key then 'r'
        else null end why
    from o left join heat h on h.topic_id = o.tid),
  pth as (
    select * from (
      select sc.*, row_number() over (partition by tid order by pos, rid) tk from sc
      where why is not null or p_kind not in ('a','w','r')) z
    where tk <= case when why = 'w' then 2 else 1 end),
  pth2 as (
    select jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', coalesce(why, 'h'), 'cat', cat) order by
      case why when 'a' then 0 when 'w' then 0 when 'r' then 1 when 'w2' then 1 when 'g' then 2 else 3 end, hk desc) j
    from (select * from pth order by case why when 'a' then 0 when 'w' then 0 when 'r' then 1 when 'w2' then 1 when 'g' then 2 else 3 end, hk desc limit v_lim) q)
  select coalesce(j, '[]') into v_path from pth2;

  -- 378: 배우로 시작하면 그 배우와 같은 권역 배우가 후보의 절반 이상인 판을 먼저 잇는다(why 'n')
  if v_near then
    with z0 as (
      select distinct on (r.topic_id) r.topic_id tid, r.id rid, t.cat, coalesce(t.buzz,0) + (abs(hashtext(r.topic_id || current_date::text)) % 20) b
      from roles r join topics t on t.id = r.topic_id
      where r.slot is not null and r.stage in ('dream','rumor') and (t.closed_at is null and t.opens_at <= now() and now() < t.closes_at) and not (r.id = any(coalesce(p_done,'{}')))
        and not exists (select 1 from jsonb_array_elements(v_path) e where e->>'tid' = r.topic_id)
        and (select count(*) >= 4 and count(*) filter (where p.region = v_reg) * 2 >= count(*)
             from candidates c join people p on p.id = c.person_id where c.role_id = r.id and c.in_set)
      order by r.topic_id, r.pos, r.id)
    select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', 'n', 'cat', cat) order by b desc, tid), '[]') into v_n from z0;
    if jsonb_array_length(v_n) = 0 then
      v_near := false;  -- 이 권역 배우가 후보인 판이 없으면 예전 방식 그대로
    elsif jsonb_array_length(v_path) + jsonb_array_length(v_n) >= v_lim then
      -- 4, 7번째 탐색 판도 같은 권역에서: 앞 여섯 자리 밖의 판 중 앞 여섯 자리에 가장 적게 나온 종류 먼저
      with al as (select e, o from jsonb_array_elements(v_path || v_n) with ordinality w(e, o)),
      ot as (select a.e, a.o, (select count(*) from al b where b.o <= v_lim - 2 and b.e->>'cat' = a.e->>'cat')
                + row_number() over (partition by a.e->>'cat' order by a.o) s
             from al a where a.o > greatest(v_lim - 2, jsonb_array_length(v_path)))
      select coalesce(jsonb_agg(e || '{"why":"x"}' order by s, o), '[]') into v_x from (select * from ot order by s, o limit 2) q;
      select v_path || coalesce(jsonb_agg(e order by o), '[]') into v_path from jsonb_array_elements(v_n) with ordinality w(e, o)
        where not exists (select 1 from jsonb_array_elements(v_x) x where x->>'tid' = e->>'tid');
    else
      v_path := v_path || v_n; v_x := '[]';  -- 모자란 자리만 아래 예전 방식으로 채움
    end if;
  end if;

  if jsonb_array_length(v_path) < v_lim - 2 then
    select v_path || coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', 'h', 'cat', cat)), '[]') into v_path from (
      select * from (
      select distinct on (r.topic_id) r.topic_id tid, r.id rid, t.cat, coalesce(t.buzz,0) b
      from roles r join topics t on t.id = r.topic_id
      where r.slot is not null and r.stage in ('dream','rumor') and (t.closed_at is null and t.opens_at <= now() and now() < t.closes_at) and not (r.id = any(coalesce(p_done,'{}')))
        and not exists (select 1 from jsonb_array_elements(v_path) e where e->>'tid' = r.topic_id)
        and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4
      order by r.topic_id, r.pos, r.id) z0
      order by b desc limit greatest(0, v_lim - 2 - jsonb_array_length(v_path))) z;
  end if;

  -- 같은 권역 판이 모자라면 남은 자리 수만큼만, 같은 권역 판 뒤에 붙임
  if not v_near or jsonb_array_length(v_path) + jsonb_array_length(v_x) < v_lim then
  select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', 'x', 'cat', cat)), '[]') into v_x from (
    select * from (
      select distinct on (t.cat) r.topic_id tid, r.id rid, t.cat, coalesce(t.buzz,0) + (abs(hashtext(r.topic_id || current_date::text)) % 20) b
      from roles r join topics t on t.id = r.topic_id
      where r.slot is not null and r.stage in ('dream','rumor') and (t.closed_at is null and t.opens_at <= now() and now() < t.closes_at) and not (r.id = any(coalesce(p_done,'{}')))
        and t.cat not in (select e->>'cat' from jsonb_array_elements(v_path) e)
        and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4
      order by t.cat, coalesce(t.buzz,0) desc, r.pos) z
    order by b desc limit case when v_near then least(2, v_lim - jsonb_array_length(v_path)) else 2 end) q;
    if v_near then v_path := v_path || v_x; v_x := '[]'; end if;
  end if;

  v_all := '[]';
  for r in select value from jsonb_array_elements(v_path) loop
    if jsonb_array_length(v_all) < v_lim and jsonb_array_length(v_all) in (3, 6) and jsonb_array_length(v_x) > 0 then
      v_all := v_all || jsonb_build_array(v_x->0); v_x := v_x - 0;
    end if;
    exit when jsonb_array_length(v_all) >= v_lim;
    v_all := v_all || jsonb_build_array(r);
  end loop;
  while jsonb_array_length(v_all) < v_lim and jsonb_array_length(v_x) > 0 loop v_all := v_all || jsonb_build_array(v_x->0); v_x := v_x - 0; end loop;

  for r in select value from jsonb_array_elements(v_all) loop
    v_ax := v_ord[(i % 6) + 1]; i := i + 1;
    v_anchor := case when r->>'why' = 'a' then (select c.id from candidates c where c.role_id = (r->>'rid')::bigint and c.in_set and c.person_id = v_pid limit 1) end;
    with cc as (
      select c.id, (public._cand_ax(c.id)->'v'->>v_ax)::real x, row_number() over (order by c.id) rn
      from candidates c where c.role_id = (r->>'rid')::bigint and c.in_set and c.person_id is not null and c.id is distinct from v_anchor),
    lo as (select id, row_number() over (order by x, rn) k from cc where x is not null),
    hi as (select id, row_number() over (order by x desc, rn) k from cc where x is not null),
    pick as (
      select id from lo where k <= 2
      union select id from hi where k <= 2),
    fill as (select id, 0 o from pick union all select id, 1 o from cc where id not in (select id from pick))
    select array(select v_anchor where v_anchor is not null union all (select id from fill order by o, id limit case when v_anchor is null then 4 else 3 end)) into v_c;
    v_rows := v_rows || jsonb_build_array(r || jsonb_build_object('cands', to_jsonb(v_c), 'ax', v_ax));
  end loop;
  return v_rows;
end $function$;
