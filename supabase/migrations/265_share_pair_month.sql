-- 265 (12/10 밤 추가 회차, 이슈 #50 4, 5번. 함수만, 표와 열 변경 없음. 262~264는 다른 세션 브랜치가 쓰고 있어 건너뜀)
-- 1) share_answer: 공유자 알림을 누르면 친구 비교 화면(#pair/<기록 id>)으로. 나머지는 261과 같음
-- 2) share_pair(eid): 공유자 본인만. 그 답의 배역, 내 픽, 친구 픽(친구가 공개 프로필이면 닉네임). 두 사람 픽만, 득표 없음
-- 3) my_month_card(ym): 이달의 내 캐스팅 카드 자료(그달 표 수, 작품 수, 가장 많이 고른 배우, 적중, 지금 1위와 같은 비율, 성향 한 줄)
-- 되돌리기: down/265_share_pair_month.down.sql

create or replace function public.share_answer(p_ref text, p_rid bigint, p_cid bigint, p_sid text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_uid uuid; v_me uuid := auth.uid(); v_pick bigint; v_nm text; v_same boolean; r record; v_my text; v_sent boolean := false; v_eid bigint;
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
    values (p_sid, v_me, 'share_vote', r.topic_id, p_rid, p_cid, jsonb_build_object('r', left(p_ref, 40), 'same', v_same, 'ru', v_uid))
    returning id into v_eid;
    if v_uid is not null and v_uid is distinct from v_me
       and (select count(*) from notices where user_id = v_uid and kind = 'share' and created_at > now() - interval '1 day') < 10
       and (select count(*) from notices where user_id = v_uid and kind = 'share' and topic_id = r.topic_id and created_at > now() - interval '1 day') < 3 then
      select nickname into v_my from profiles where id = v_me;
      insert into notices(user_id, kind, topic_id, body, link)
      values (v_uid, 'share', r.topic_id,
        format('%s 내가 공유한 《%s》 %s 역 캐스팅에 답했어요. %s', coalesce(v_my || '님이', '누군가'), r.title, r.ch,
          case when v_pick is null then '어떤 배우를 골랐는지 결과에서 확인해 보세요' when v_same then '나와 같은 배우를 골랐어요' else '나와 다른 배우를 골랐어요' end),
        '#pair/' || v_eid);
      v_sent := true;
    end if;
  end if;
  return jsonb_build_object('same', v_same, 'pick', v_pick, 'pick_name', v_nm, 'sent', v_sent);
end $function$;

create or replace function public.share_pair(p_eid bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare v_me uuid := auth.uid(); e record; r record; v_mine bigint; v_fr text;
begin
  if v_me is null then return null; end if;
  -- 공유자 판정은 닉네임이 아니라 기록 때 넣은 공유자 uid(ru)로(닉네임을 바꾸거나 다른 사람이 옛 닉네임을 가져가도 안전, 리뷰 반영)
  select id, role_id, candidate_id, user_id, created_at into e from ux_events where id = p_eid and kind = 'share_vote' and meta->>'ru' = v_me::text;
  if not found then return null; end if;
  select ro.id, ro.ch, ro.topic_id, tp.title, tp.cat into r from roles ro join topics tp on tp.id = ro.topic_id where ro.id = e.role_id;
  if not found then return null; end if;
  select candidate_id into v_mine from votes where user_id = v_me and role_id = e.role_id limit 1;
  if e.user_id is not null then select nickname into v_fr from profiles where id = e.user_id and coalesce(private, false) = false; end if;
  return jsonb_build_object('rid', r.id, 'ch', r.ch, 'tid', r.topic_id, 'title', r.title, 'cat', r.cat, 'at', e.created_at,
    'mine', (select jsonb_build_object('id', c.id, 'name', c.name) from candidates c where c.id = v_mine),
    'friend', (select jsonb_build_object('id', c.id, 'name', c.name) from candidates c where c.id = e.candidate_id),
    'friend_nick', v_fr);
end $function$;

create or replace function public.my_month_card(p_ym text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare v_me uuid := auth.uid(); m0 timestamptz; m1 timestamptz; v_ym text; j jsonb;
begin
  if v_me is null then return null; end if;
  if p_ym ~ '^\d{4}-\d{2}$' then
    m0 := (p_ym || '-01')::timestamp at time zone 'Asia/Seoul';
  else
    m0 := (date_trunc('month', now() at time zone 'Asia/Seoul') - interval '1 month') at time zone 'Asia/Seoul';
  end if;
  m1 := ((m0 at time zone 'Asia/Seoul') + interval '1 month') at time zone 'Asia/Seoul';
  v_ym := to_char(m0 at time zone 'Asia/Seoul', 'YYYY-MM');
  with mv as (
    select v.role_id, v.candidate_id, v.created_at, c.name, r.topic_id, r.actor, r.announced_at
    from votes v join candidates c on c.id = v.candidate_id join roles r on r.id = v.role_id
    where v.user_id = v_me and v.created_at >= m0 and v.created_at < m1
  ), fav as (
    select name, count(*) n from mv group by name having count(*) >= 2 order by count(*) desc, name limit 1
  ), top1 as (
    select mv.role_id, mv.candidate_id = (select v2.candidate_id from votes v2 where v2.role_id = mv.role_id group by v2.candidate_id order by sum(v2.weight) desc, v2.candidate_id limit 1) same
    from mv
  )
  select jsonb_build_object('ym', v_ym, 'picks', (select count(*) from mv), 'titles', (select count(distinct topic_id) from mv),
    'fav', (select name from fav), 'fav_n', (select n from fav),
    'hits', (select count(*) from mv where actor is not null and name = actor and (announced_at is null or created_at < announced_at)),
    'same_rate', (select round(100.0 * count(*) filter (where same) / nullif(count(*), 0)) from top1))
  into j;
  return j;
end $function$;

revoke all on function public.share_pair(bigint) from public, anon;
revoke all on function public.my_month_card(text) from public, anon;
grant execute on function public.share_pair(bigint) to authenticated;
grant execute on function public.my_month_card(text) to authenticated;
