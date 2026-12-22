-- 378 되돌리기: 378 직전 서버 정의의 first_deck으로. 스위치 줄은 남겨 둠(읽는 곳 없음)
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
begin
  select array_agg(k order by u desc, k) into v_ord from (
    select k, coalesce((p_prof->'u'->>(k))::real, 1 - k * 0.01) u from generate_series(0,5) k) z;
  if p_kind = 'w' then select t.work->>'tmdb', t.work->'genres', t.cat into v_tmdb, v_gen, v_cat from topics t where t.id = p_key; end if;

  with o as materialized (
    select r.id rid, r.topic_id tid, r.rtype, r.pos, t.cat, t.work->'genres' gen, t.work->>'tmdb' tmdb, coalesce(t.buzz, 0) buzz
    from roles r join topics t on t.id = r.topic_id
    where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id)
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

  if jsonb_array_length(v_path) < v_lim - 2 then
    select v_path || coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', 'h', 'cat', cat)), '[]') into v_path from (
      select * from (
      select distinct on (r.topic_id) r.topic_id tid, r.id rid, t.cat, coalesce(t.buzz,0) b
      from roles r join topics t on t.id = r.topic_id
      where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id) and not (r.id = any(coalesce(p_done,'{}')))
        and not exists (select 1 from jsonb_array_elements(v_path) e where e->>'tid' = r.topic_id)
        and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4
      order by r.topic_id, r.pos, r.id) z0
      order by b desc limit greatest(0, v_lim - 2 - jsonb_array_length(v_path))) z;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', 'x', 'cat', cat)), '[]') into v_x from (
    select * from (
      select distinct on (t.cat) r.topic_id tid, r.id rid, t.cat, coalesce(t.buzz,0) + (abs(hashtext(r.topic_id || current_date::text)) % 20) b
      from roles r join topics t on t.id = r.topic_id
      where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id) and not (r.id = any(coalesce(p_done,'{}')))
        and t.cat not in (select e->>'cat' from jsonb_array_elements(v_path) e)
        and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4
      order by t.cat, coalesce(t.buzz,0) desc, r.pos) z
    order by b desc limit 2) q;

  v_all := '[]';
  for r in select value from jsonb_array_elements(v_path) loop
    if jsonb_array_length(v_all) in (3, 6) and jsonb_array_length(v_x) > 0 then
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

update app_config set v = v || '{"on":false}' where k = 'deck_near';
