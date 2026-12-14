-- 308 되돌리기: 숨긴 판과 촉을 이전 값으로
update pm_market m set status = m.ref->'hide_prev'->>'status', closes_at = (m.ref->'hide_prev'->>'closes_at')::timestamptz, ref = m.ref - 'hide_prev'
from topics t where t.id = m.topic_id and m.status = 'draft' and t.auto->'hide'->>'reason' = 'remake_recent' and m.ref ? 'hide_prev';
update topics t set opens_at = (t.auto->'hide'->>'prev_opens_at')::timestamptz, closes_at = (t.auto->'hide'->>'prev_closes_at')::timestamptz,
  auto = (t.auto - 'hide' - 'status') || case when t.auto->'hide'->>'prev_status' is not null then jsonb_build_object('status', t.auto->'hide'->>'prev_status') else '{}'::jsonb end
where t.auto->'hide'->>'reason' = 'remake_recent';
-- _topics_recent_guard는 250의 정의로 다시 만들 것
drop function if exists public.topic_remake_recent(text, jsonb, jsonb);
