-- 250 (12/9, 이슈 #31 David 결정): 원작 영상이 최근 2년 안에 나온(또는 나올) 판은 새로 열지 않음. 원작 캐스팅 존중
-- 기준: topics.work.kind가 영화나 드라마이고, 날짜가 있으면 오늘 기준 24개월 안, 연도만 있으면 (올해 - 1)년 이후(보수적).
--       연도를 모르면 판단하지 않음. 원작이 소설, 웹툰, 게임, 애니처럼 실사 캐스팅이 없는 판(work.kind가 그 밖)은 해당 없음.
--       지금 캐스팅 중인 새 작품 판(auto.src prod, cast_signal, scout)은 캐스팅 예측이 목적이라 제외. 운영자가 일부러 열려면 auto.recent_ok = true
-- 숨긴 판의 열린 배역 촉(pm_market)도 정산 없이 draft로 돌림(이전 값 ref.hide_prev)
-- 함께 고침: dc_round_tick이 반려(rejected)나 대기(pending) 초안까지 정산하고 이틀 뒤 새 회차로 다시 열던 문제
--   (12/9 기준 반려한 Spider-Man, 마이클, 행복을 찾아서, 좋은 친구들, 히든 피겨스 5개가 2회차로 열려 있었음)

-- 1. 판정 함수(모든 판 생성 경로가 같이 씀: 아래 트리거, auto_approve)
create or replace function public.topic_too_recent(p_work jsonb, p_auto jsonb default null)
returns boolean
language sql
stable
set search_path to 'public'
as $function$
  select coalesce(
    p_work->>'kind' in ('영화', '드라마')
    and coalesce(p_auto->>'src', '') not in ('prod', 'cast_signal', 'scout')
    and coalesce((p_auto->>'recent_ok')::boolean, false) = false
    and case
      when coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date', '') ~ '^\d{4}-\d{2}-\d{2}'
        then left(coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date'), 10)::date > (now() - interval '24 months')::date
      when coalesce(p_work->>'year', '') ~ '^\d{4}'
        then left(p_work->>'year', 4)::int >= extract(year from now())::int - 1
      else false
    end, false)
$function$;

-- 다시 열 수 있는 날(기준을 벗어나는 날). 날짜가 있으면 그 날 + 24개월, 연도만 있으면 그 해 + 2년 1월 1일
create or replace function public.topic_recent_until(p_work jsonb)
returns date
language sql
stable
set search_path to 'public'
as $function$
  select case
    when coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date', '') ~ '^\d{4}-\d{2}-\d{2}'
      then (left(coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date'), 10)::date + interval '24 months')::date
    when coalesce(p_work->>'year', '') ~ '^\d{4}'
      then make_date(left(p_work->>'year', 4)::int + 2, 1, 1)
  end
$function$;

-- 2. 새 판이 들어올 때(autogen, ipgen, prodgen, 제안 판 열기 등 모든 경로) 최근 원작이면 숨긴 채로 저장
create or replace function public._topics_recent_guard()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  -- 수정 때는 아직 공개 전인 대기 초안만 판정(이미 열린 판이 표 받는 중에 사라지지 않게)
  if tg_op = 'UPDATE' and coalesce(old.auto->>'status', '') <> 'pending' then return new; end if;
  if public.topic_too_recent(new.work, new.auto) then
    new.auto := coalesce(new.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
      'hide', jsonb_build_object('reason', 'too_recent', 'at', now(), 'until', public.topic_recent_until(new.work),
        'prev_status', new.auto->>'status', 'prev_opens_at', new.opens_at, 'prev_closes_at', new.closes_at));
    new.opens_at := '2099-01-01 00:00:00+00';
    new.closes_at := '2099-01-15 00:00:00+00';
  end if;
  return new;
end $function$;
drop trigger if exists topics_recent_guard on public.topics;
create trigger topics_recent_guard before insert or update of work on public.topics for each row execute function public._topics_recent_guard();

-- 3. 승인 대기열: 최근 원작이라 제외된 초안도 30일 동안 사유와 함께 보여 줌(승인 버튼 없음)
CREATE OR REPLACE FUNCTION public.auto_queue()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform op_check();
  return coalesce((select jsonb_agg(x order by x->>'at' desc) from (
    select jsonb_build_object('id', t.id, 'title', t.title, 'info', t.info, 'cat', t.cat, 'poster', t.work->>'poster', 'auto', t.auto, 'at', coalesce(t.auto->'hide'->>'at', t.auto->>'at'),
      'roles', (select jsonb_agg(jsonb_build_object('rid', r.id, 'ch', r.ch, 'orig', r.orig, 'slot', r.slot,
        'cands', (select jsonb_agg(c.name order by c.id) from candidates c where c.role_id = r.id and coalesce(c.in_set, true))) order by r.pos)
        from roles r where r.topic_id = t.id)) x
    from topics t where t.auto->>'status' = 'pending'
      or (t.auto->>'status' = 'excluded' and (t.auto->'hide'->>'at')::timestamptz > now() - interval '30 days')) s), '[]'::jsonb);
end $function$;

-- 4. 승인할 때도 한 번 더 확인
CREATE OR REPLACE FUNCTION public.auto_approve(tid text, days integer DEFAULT 7)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare t topics;
begin
  perform op_check();
  select * into t from topics where id = tid;
  if found and public.topic_too_recent(t.work, t.auto) then raise exception '원작이 최근 2년 안에 나온 작품이라 열 수 없어요'; end if;
  update topics set opens_at = now(), closes_at = now() + make_interval(days => greatest(1, least(days, 30))),
    auto = auto || jsonb_build_object('status', 'approved', 'decided_at', now())
  where id = tid and auto->>'status' = 'pending';
  if not found then raise exception '대기 중인 판이 아니에요'; end if;
end $function$;

-- 5. 회차 돌리기: 공개 전(opens_at이 미래) 판과 반려, 대기, 제외된 초안은 정산하지도 다시 열지도 않음
CREATE OR REPLACE FUNCTION public.dc_round_tick(per_day integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tid text; settled text[] := '{}'; opened text[] := '{}'; today_n int;
begin
  for tid in select id from topics where settled_at is null and closes_at <= now()
      and (opens_at is null or opens_at <= now()) and coalesce(auto->>'status', '') not in ('pending', 'rejected', 'excluded')
      order by closes_at loop
    perform dc_round_settle(tid); settled := settled || tid;
  end loop;
  select count(*) into today_n from topics where opens_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul' and opens_at <= now();
  for tid in select id from topics where closed_at is not null and settled_at is not null and closed_at <= now() - interval '2 days'
      and closes_at < now() + interval '200 days'
      and (opens_at is null or opens_at <= now()) and coalesce(auto->>'status', '') not in ('pending', 'rejected', 'excluded')
      and not public.topic_too_recent(work, auto)
      order by closed_at limit greatest(per_day - today_n, 0) loop
    insert into votes_archive(user_id, role_id, candidate_id, weight, created_at, season)
      select v.user_id, v.role_id, v.candidate_id, v.weight, v.created_at, t.season from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id where r.topic_id = tid;
    delete from votes v using roles r where r.id = v.role_id and r.topic_id = tid;
    update topics set season = season + 1, opens_at = now(), closes_at = now() + interval '7 days', closed_at = null, settled_at = null where id = tid;
    opened := opened || tid;
  end loop;
  perform fl_settle_due();
  return jsonb_build_object('settled', settled, 'opened', opened);
end $function$;

-- 6. 지금 열린 판과 대기 초안 중 최근 원작인 판은 정산과 결과 알림 없이 숨김(삭제 아님, 표와 댓글 보존). 이전 값은 auto.hide에
update topics t set
  auto = coalesce(t.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
    'hide', jsonb_build_object('reason', 'too_recent', 'at', now(), 'until', public.topic_recent_until(t.work),
      'prev_status', t.auto->>'status', 'prev_opens_at', t.opens_at, 'prev_closes_at', t.closes_at)),
  opens_at = '2099-01-01 00:00:00+00', closes_at = '2099-01-15 00:00:00+00'
where t.closed_at is null and t.settled_at is null
  and coalesce(t.auto->>'status', '') <> 'rejected'
  and public.topic_too_recent(t.work, t.auto);

-- 7. 반려했는데 회차 돌리기로 다시 열린 초안을 다시 숨김(이전 값은 auto.reopen_fix에). 최근 원작이면 auto.hide 사유도 남김
update topics t set
  auto = t.auto || jsonb_build_object('reopen_fix', jsonb_build_object('at', now(), 'prev_opens_at', t.opens_at, 'prev_closes_at', t.closes_at, 'prev_season', t.season))
    || case when public.topic_too_recent(t.work, t.auto) then jsonb_build_object('hide', jsonb_build_object('reason', 'too_recent', 'at', now(), 'until', public.topic_recent_until(t.work), 'prev_status', 'rejected', 'prev_opens_at', t.opens_at, 'prev_closes_at', t.closes_at, 'keep_status', true)) else '{}'::jsonb end,
  opens_at = '2099-01-01 00:00:00+00', closed_at = coalesce(t.closed_at, now()), settled_at = coalesce(t.settled_at, now())
where t.auto->>'status' = 'rejected' and t.opens_at <= now() and t.closed_at is null;

-- 다시 열 때(until 뒤): 판은 auto.hide의 이전 값으로, 촉은 ref.hide_prev가 있는 draft를 open으로 되돌리고 closes_at을 새 마감으로
--   (pm_market_role_pair 유니크 인덱스 때문에 pm_ensure가 같은 쌍의 새 촉을 만들지 못함)
-- 8. 6, 7단계로 숨긴 판의 열린 배역 촉은 정산 없이 draft로(목록, 걸기, 정산에서 빠짐. 이전 값 ref.hide_prev)
update pm_market m set
  ref = coalesce(m.ref, '{}'::jsonb) || jsonb_build_object('hide_prev', jsonb_build_object('status', m.status, 'closes_at', m.closes_at, 'at', now())),
  status = 'draft'
from topics t
where t.id = m.topic_id and m.status = 'open'
  and (t.auto->'hide'->>'reason' = 'too_recent' or t.auto ? 'reopen_fix');
