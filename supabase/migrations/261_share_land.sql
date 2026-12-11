-- 261 (12/10 밤, 이슈 #50 SNS 공유 개선 3, 4, 7번)
-- 표와 열은 새로 만들지 않음(B 등급: 함수만). 기록은 기존 ux_events, 알림은 기존 notices(kind share)
-- 1) share_land(rid, ref, cid): 공유 링크로 들어온 사람의 한 장 화면 자료. 로그인 없이 읽기만
--    배역 이름, 작품, 열린 판인지, 세트 후보, 공유한 사람의 픽(공개 프로필의 실제 표만)
-- 2) share_answer(ref, rid, cid, sid): 그 화면에서 고른 뒤 부름. 공유자와 같은 배우인지 돌려주고,
--    공유자에게 사이트 안 알림 "누가 당신의 캐스팅에 답했어요"(그 주소로 들어온 기기만, 같은 기기와 배역은 30일에 한 번, 기기당 하루 20건, 공유자당 하루 10건, 작품당 3건)
--    ux_events kind share_vote도 여기서 남김(화면에서 따로 남기지 않음)
-- 3) admin_share_funnel(days): 관리자 화면 공유 깔때기(노출, 완료, 방문, 첫 표, 가입). QA 기기(sid qa_)와 테스트 계정 제외
-- 되돌리기: down/261_share_land.down.sql

create or replace function public.share_land(p_rid bigint, p_ref text default null, p_cid bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare r record; t record; v_pick bigint; v_uid uuid;
begin
  select id, topic_id, ch, stage into r from roles where id = p_rid;
  if not found then return null; end if;
  select id, title, cat, closed_at, opens_at, closes_at into t from topics where id = r.topic_id;
  if not found or (t.opens_at is not null and t.opens_at > now()) then return null; end if;
  -- 공유자의 픽은 공개 프로필의 실제 표만(링크의 c는 꾸며낼 수 있어 쓰지 않음, 리뷰 반영). p_cid는 호환용으로만 받음
  if p_ref is not null then
    select id into v_uid from profiles where nickname = p_ref and coalesce(private, false) = false;
    if v_uid is not null then select candidate_id into v_pick from votes where user_id = v_uid and role_id = p_rid limit 1; end if;
  end if;
  return jsonb_build_object(
    'rid', r.id, 'ch', r.ch, 'tid', t.id, 'title', t.title, 'cat', t.cat,
    'open', (t.closed_at is null and (t.closes_at is null or t.closes_at > now()) and coalesce(r.stage, '') not in ('cast', 'actor')),
    'pick', v_pick,
    'cands', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'pid', c.person_id) order by c.id)
      from candidates c where c.role_id = p_rid and coalesce(c.in_set, true)), '[]'::jsonb));
end $function$;

create or replace function public.share_answer(p_ref text, p_rid bigint, p_cid bigint, p_sid text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_uid uuid; v_me uuid := auth.uid(); v_pick bigint; v_nm text; v_same boolean; r record; v_my text; v_sent boolean := false;
begin
  if p_sid is null or char_length(p_sid) not between 8 and 40 then return null; end if;
  select ro.id, ro.ch, ro.topic_id, tp.title into r from roles ro join topics tp on tp.id = ro.topic_id where ro.id = p_rid;
  if not found or not exists(select 1 from candidates where id = p_cid and role_id = p_rid) then return null; end if;
  select id into v_uid from profiles where nickname = p_ref and coalesce(private, false) = false;
  if v_uid is not null then select candidate_id into v_pick from votes where user_id = v_uid and role_id = p_rid limit 1; end if;
  v_same := v_pick is not null and v_pick = p_cid;
  select name into v_nm from candidates where id = v_pick;
  -- 남용 막기(리뷰 반영): 이 기기가 하루 안에 이 공유 주소(배역, 공유자)로 들어온 기록(share_land)이 있어야 하고, 기기당 하루 20건
  if not exists(select 1 from ux_events where kind = 'share_land' and sid = p_sid and role_id = p_rid and meta->>'r' = p_ref and created_at > now() - interval '1 day')
     or (select count(*) from ux_events where kind = 'share_vote' and sid = p_sid and created_at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('same', v_same, 'pick', v_pick, 'pick_name', v_nm, 'sent', false);
  end if;
  -- 같은 기기, 같은 배역, 같은 공유자는 30일에 한 번만 기록하고 알림
  if not exists(select 1 from ux_events where kind = 'share_vote' and sid = p_sid and role_id = p_rid and meta->>'r' = p_ref and created_at > now() - interval '30 days') then
    insert into ux_events(sid, user_id, kind, topic_id, role_id, candidate_id, meta)
    values (p_sid, v_me, 'share_vote', r.topic_id, p_rid, p_cid, jsonb_build_object('r', left(p_ref, 40), 'same', v_same));
    if v_uid is not null and v_uid is distinct from v_me
       and (select count(*) from notices where user_id = v_uid and kind = 'share' and created_at > now() - interval '1 day') < 10
       and (select count(*) from notices where user_id = v_uid and kind = 'share' and topic_id = r.topic_id and created_at > now() - interval '1 day') < 3 then
      select nickname into v_my from profiles where id = v_me;
      insert into notices(user_id, kind, topic_id, body, link)
      values (v_uid, 'share', r.topic_id,
        format('%s 내가 공유한 《%s》 %s 역 캐스팅에 답했어요. %s', coalesce(v_my || '님이', '누군가'), r.title, r.ch,
          case when v_pick is null then '어떤 배우를 골랐는지 결과에서 확인해 보세요' when v_same then '나와 같은 배우를 골랐어요' else '나와 다른 배우를 골랐어요' end),
        '#' || r.topic_id);
      v_sent := true;
    end if;
  end if;
  return jsonb_build_object('same', v_same, 'pick', v_pick, 'pick_name', v_nm, 'sent', v_sent);
end $function$;

create or replace function public.admin_share_funnel(days int default 7)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare d int := least(greatest(coalesce(days, 7), 1), 90);
begin
  perform admin_check();
  return (
    with e as (
      select u.* from ux_events u
      left join profiles p on p.id = u.user_id
      where u.created_at > now() - make_interval(days => d)
        and u.kind in ('share_view', 'share_done', 'share_land', 'share_vote')
        and u.sid not like 'qa\_%' and coalesce(p.test_tag, '') <> 'qa'
    ), land as (
      select sid, min(created_at) as t0 from e where kind = 'share_land' group by sid
    ), joined as (
      select count(distinct p.id) n from land l
      join ux_events u on u.sid = l.sid and u.user_id is not null and u.created_at >= l.t0
      join profiles p on p.id = u.user_id and p.created_at >= l.t0 and coalesce(p.test_tag, '') <> 'qa'
    )
    select jsonb_build_object(
      'days', d,
      'view', (select count(*) from e where kind = 'share_view'),
      'done', (select count(*) from e where kind = 'share_done'),
      'land', (select count(distinct sid) from e where kind = 'share_land'),
      'vote', (select count(distinct sid) from e where kind = 'share_vote'),
      'join', (select n from joined),
      'by_kind', coalesce((select jsonb_agg(x order by x.ndone desc) from (
        select coalesce(meta->>'s', '?') s,
          count(*) filter (where kind = 'share_view') as nview,
          count(*) filter (where kind = 'share_done') as ndone,
          count(distinct sid) filter (where kind = 'share_land') as nland
        from e group by 1) x), '[]'::jsonb),
      'by_via', coalesce((select jsonb_object_agg(v, n) from (
        select coalesce(meta->>'via', '?') v, count(*) n from e where kind = 'share_done' group by 1) y), '{}'::jsonb)));
end $function$;

revoke all on function public.share_land(bigint, text, bigint) from public;
revoke all on function public.share_answer(text, bigint, bigint, text) from public;
revoke all on function public.admin_share_funnel(int) from public, anon;
grant execute on function public.share_land(bigint, text, bigint) to anon, authenticated;
grant execute on function public.share_answer(text, bigint, bigint, text) to anon, authenticated;
grant execute on function public.admin_share_funnel(int) to authenticated;
