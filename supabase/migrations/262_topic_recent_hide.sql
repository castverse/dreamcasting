-- 262 (12/11 밤, 이슈 #48): 최근 실사판(work.live)을 판에 넣고, 24개월 안이면 259와 같은 방식으로 숨기는 함수
-- Edge Function prior { live: true }가 부름. live는 서버에서 work에 합침(다른 세션이 그사이 바꾼 work 항목을 덮지 않게)
-- 대기 초안은 입력 트리거가 숨기지만 승인된 판과 상태 없는 판은 이 함수가 숨김. 이미 too_recent로 숨긴 판은 until과 근거만 새로
-- 숨김만(삭제 없음): auto.status excluded, auto.hide에 이전 값과 근거, opens_at 2099, 열린 촉은 draft(hide_prev에 이전 값). 판정은 topic_too_recent 그대로
-- 캐스팅을 따라가는 판(연결된 보도, 소문 시각, 발표된 배역)은 함수 쪽에서도 다시 걸러 건드리지 않음
-- 되돌리기: down/262_topic_recent_hide.down.sql
create or replace function public.topic_recent_hide(p_id text, p_live jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare n int := 0; m int := 0; u int := 0; tr boolean; st0 text;
begin
  if p_live is null or coalesce(p_live->>'date', '') !~ '^\d{4}-\d{2}-\d{2}' then
    return jsonb_build_object('err', 'live date');
  end if;
  tr := exists (select 1 from cast_signal where topic_id = p_id and coalesce(status, '') <> 'rejected')
     or exists (select 1 from roles where topic_id = p_id and (rumor_at is not null or stage = 'cast'));
  if tr then return jsonb_build_object('tracking', true); end if;

  select coalesce(auto->>'status', '') into st0 from topics where id = p_id;
  -- live 합치기(더 늦은 날짜이거나 저장된 날짜 형식이 틀렸을 때). 대기 초안은 이 수정에 입력 트리거가 바로 숨김
  update topics t set work = coalesce(t.work, '{}'::jsonb) || jsonb_build_object('live', p_live)
  where t.id = p_id
    and (coalesce(t.work->'live'->>'date', '') !~ '^\d{4}-\d{2}-\d{2}'
      or left(t.work->'live'->>'date', 10) < left(p_live->>'date', 10));

  -- 이미 too_recent로 숨긴 판: until과 근거만 새로
  update topics t set auto = jsonb_set(jsonb_set(t.auto, '{hide,until}',
      coalesce(to_jsonb(public.topic_recent_until(t.work)), t.auto->'hide'->'until', 'null'::jsonb)),
    '{hide,live}', coalesce(t.work->'live', p_live))
  where t.id = p_id and st0 = 'excluded' and t.auto->>'status' = 'excluded' and t.auto->'hide'->>'reason' = 'too_recent';
  get diagnostics u = row_count;

  update topics t set
    auto = coalesce(t.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
      'hide', jsonb_build_object('reason', 'too_recent', 'at', now(), 'until', public.topic_recent_until(t.work),
        'live', t.work->'live', 'prev_status', t.auto->>'status', 'prev_opens_at', t.opens_at, 'prev_closes_at', t.closes_at)),
    opens_at = '2099-01-01 00:00:00+00', closes_at = '2099-01-15 00:00:00+00'
  where t.id = p_id and t.closed_at is null and t.settled_at is null
    and coalesce(t.auto->>'status', '') not in ('rejected', 'excluded')
    and public.topic_too_recent(t.work, t.auto);
  get diagnostics n = row_count;
  -- 대기 초안이 위 합치기에서 트리거로 숨겨진 경우도 숨긴 것으로 셈
  if n = 0 and st0 <> 'excluded' and exists (select 1 from topics where id = p_id and auto->>'status' = 'excluded') then n := 1; end if;
  if n > 0 then
    update pm_market pm set
      ref = coalesce(pm.ref, '{}'::jsonb) || jsonb_build_object('hide_prev', jsonb_build_object('status', pm.status, 'closes_at', pm.closes_at, 'at', now())),
      status = 'draft'
    where pm.topic_id = p_id and pm.status = 'open';
    get diagnostics m = row_count;
  end if;
  return jsonb_build_object('hidden', n, 'markets', m, 'until_updated', u);
end $function$;

revoke all on function public.topic_recent_hide(text, jsonb) from public, anon, authenticated;
grant execute on function public.topic_recent_hide(text, jsonb) to service_role;
