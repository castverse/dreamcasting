-- 500: 링크로 온 사람의 한 배역 화면(share_land)이 원작 배우도 돌려줌(12/29 PT David: 첫 화면을 사선으로). 공개 정보만.
-- 되돌리기 supabase/migrations/down/500_share_land_orig.down.sql
CREATE OR REPLACE FUNCTION public.share_land(p_rid bigint, p_ref text DEFAULT NULL::text, p_cid bigint DEFAULT NULL::bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; t record; v_pick bigint; v_uid uuid;
begin
  select id, topic_id, ch, stage, orig, orig_pid into r from roles where id = p_rid;
  if not found then return null; end if;
  select id, title, cat, closed_at, opens_at, closes_at into t from topics where id = r.topic_id;
  if not found or (t.opens_at is not null and t.opens_at > now()) then return null; end if;
  if p_ref is not null then
    select id into v_uid from profiles where nickname = p_ref and coalesce(private, false) = false;
    if v_uid is not null then select candidate_id into v_pick from votes where user_id = v_uid and role_id = p_rid limit 1; end if;
  end if;
  return jsonb_build_object(
    'rid', r.id, 'ch', r.ch, 'tid', t.id, 'title', t.title, 'cat', t.cat, 'orig', r.orig, 'orig_pid', r.orig_pid,
    'open', (t.closed_at is null and (t.closes_at is null or t.closes_at > now()) and coalesce(r.stage, '') not in ('cast', 'actor')),
    'pick', v_pick,
    'cands', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'pid', c.person_id) order by c.id)
      from candidates c where c.role_id = p_rid and coalesce(c.in_set, true)), '[]'::jsonb));
end $function$;
