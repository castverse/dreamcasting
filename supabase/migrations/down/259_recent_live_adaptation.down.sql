-- 259 되돌리기: 두 판을 숨기기 전 값으로, 판정 함수는 250 정의로(250 파일 1번 단계를 다시 실행)
update pm_market m set status = coalesce(m.ref->'hide_prev'->>'status', m.status), ref = m.ref - 'hide_prev'
  from topics t where t.id = m.topic_id and t.id in ('aua21', 'aug405460') and m.ref ? 'hide_prev';
update topics set
  auto = (auto - 'hide') || jsonb_build_object('status', auto->'hide'->>'prev_status'),
  opens_at = (auto->'hide'->>'prev_opens_at')::timestamptz,
  closes_at = (auto->'hide'->>'prev_closes_at')::timestamptz,
  work = work - 'live'
where id in ('aua21', 'aug405460') and auto->'hide'->>'reason' = 'too_recent';
