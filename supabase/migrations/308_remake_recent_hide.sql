-- 308 (12/13 David): 실화(bio)와 리메이크(k2) 판은 원작 영상이 15년 안에 나왔으면 열지 않음.
-- 이미 그 배역을 연기한 배우가 생생해서 "누가 어울릴까"가 어색함(오펜하이머 2023, 울프 오브 월 스트리트 2013, 낭만닥터 김사부 2016).
-- 지금 열린 판은 삭제 없이 숨김(auto.hide reason remake_recent, 이전 값 보존, 표와 댓글 그대로). 촉은 draft로(ref.hide_prev).
create or replace function public.topic_remake_recent(p_cat text, p_work jsonb, p_auto jsonb default null)
returns boolean language sql stable set search_path to 'public' as $$
  select coalesce(p_cat in ('bio', 'k2')
    and coalesce(p_auto->>'src', '') not in ('prod', 'cast_signal', 'scout')
    and coalesce((p_auto->>'recent_ok')::boolean, false) = false
    and coalesce(p_work->>'year', '') ~ '^\d{4}'
    and left(p_work->>'year', 4)::int > extract(year from now())::int - 15, false)
$$;

create or replace function public._topics_recent_guard()
 returns trigger language plpgsql set search_path to 'public' as $function$
begin
  if tg_op = 'UPDATE' and coalesce(old.auto->>'status', '') <> 'pending' then return new; end if;
  if public.topic_too_recent(new.work, new.auto) then
    new.auto := coalesce(new.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
      'hide', jsonb_build_object('reason', 'too_recent', 'at', now(), 'until', public.topic_recent_until(new.work),
        'prev_status', new.auto->>'status', 'prev_opens_at', new.opens_at, 'prev_closes_at', new.closes_at));
    new.opens_at := '2099-01-01 00:00:00+00';
    new.closes_at := '2099-01-15 00:00:00+00';
  elsif public.topic_remake_recent(new.cat, new.work, new.auto) then
    new.auto := coalesce(new.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
      'hide', jsonb_build_object('reason', 'remake_recent', 'at', now(), 'until', make_date(left(new.work->>'year', 4)::int + 15, 1, 1),
        'prev_status', new.auto->>'status', 'prev_opens_at', new.opens_at, 'prev_closes_at', new.closes_at));
    new.opens_at := '2099-01-01 00:00:00+00';
    new.closes_at := '2099-01-15 00:00:00+00';
  end if;
  return new;
end $function$;

update topics t set
  auto = coalesce(t.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
    'hide', jsonb_build_object('reason', 'remake_recent', 'at', now(), 'until', make_date(left(t.work->>'year', 4)::int + 15, 1, 1),
      'prev_status', t.auto->>'status', 'prev_opens_at', t.opens_at, 'prev_closes_at', t.closes_at)),
  opens_at = '2099-01-01 00:00:00+00', closes_at = '2099-01-15 00:00:00+00'
where t.closed_at is null and t.settled_at is null and coalesce(t.auto->>'status', '') <> 'rejected'
  and public.topic_remake_recent(t.cat, t.work, t.auto);

update pm_market m set
  ref = coalesce(m.ref, '{}'::jsonb) || jsonb_build_object('hide_prev', jsonb_build_object('status', m.status, 'closes_at', m.closes_at, 'at', now())),
  status = 'draft'
from topics t
where t.id = m.topic_id and m.status = 'open' and t.auto->'hide'->>'reason' = 'remake_recent';
