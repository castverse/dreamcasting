-- 262 (12/11 밤, 이슈 #48): 최근 실사판(work.live)을 찾은 판을 259와 같은 방식으로 숨기는 함수
-- Edge Function prior { live: true }가 work.live를 채운 뒤 부름. 대기 초안은 입력 트리거가 이미 숨기므로 승인된 판과 상태 없는 판용
-- 숨김만(삭제 없음): auto.status excluded, auto.hide에 이전 값, opens_at 2099, 열린 촉은 draft(hide_prev에 이전 값). 판정은 topic_too_recent 그대로
-- 되돌리기: down/262_topic_recent_hide.down.sql (함수 삭제. 숨긴 판 되살리기는 auto.hide.prev_* 값으로 운영자가)
create or replace function public.topic_recent_hide(p_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare n int; m int;
begin
  update topics t set
    auto = coalesce(t.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
      'hide', jsonb_build_object('reason', 'too_recent', 'at', now(), 'until', public.topic_recent_until(t.work),
        'live', t.work->'live', 'prev_status', t.auto->>'status', 'prev_opens_at', t.opens_at, 'prev_closes_at', t.closes_at)),
    opens_at = '2099-01-01 00:00:00+00', closes_at = '2099-01-15 00:00:00+00'
  where t.id = p_id and t.closed_at is null and t.settled_at is null
    and coalesce(t.auto->>'status', '') not in ('rejected', 'excluded')
    and public.topic_too_recent(t.work, t.auto);
  get diagnostics n = row_count;
  m := 0;
  if n > 0 then
    update pm_market pm set
      ref = coalesce(pm.ref, '{}'::jsonb) || jsonb_build_object('hide_prev', jsonb_build_object('status', pm.status, 'closes_at', pm.closes_at, 'at', now())),
      status = 'draft'
    where pm.topic_id = p_id and pm.status = 'open';
    get diagnostics m = row_count;
  end if;
  return jsonb_build_object('topic', n, 'markets', m);
end $function$;

revoke all on function public.topic_recent_hide(text) from public, anon, authenticated;
grant execute on function public.topic_recent_hide(text) to service_role;
