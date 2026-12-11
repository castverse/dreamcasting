-- 259 (12/10 밤, 이슈 #31 보강, David 지적: 원피스 실사판이 넷플릭스에 이미 있는데 판이 열려 있음)
-- 250은 원작이 영화나 드라마일 때만 판정해서, 애니, 만화, 게임, 소설 원작에 최근 실사판이 있는 경우를 놓쳤음
-- 규칙 넓힘: work.live(최근 실사화 정보 {title, date})가 있으면 그 날짜로 같은 24개월 판정. 날짜가 미래(개봉 예정, 캐스팅 완료)여도 제외
-- work.live는 지금은 운영자가 넣고, 자동 채우기(TMDB 실사판 최신 방영일, 제작 중 상태)는 Edge Function prior 보강으로 따로(이슈)
-- 함께: 원피스(aua21, 넷플릭스 시즌 2 2026-03-10), 젤다의 전설(aug405460, 실사 영화 2027-04-30 개봉 예정, 2025-07 캐스팅 발표)을 250과 같은 방식으로 숨김
-- 되돌리기: down/259_recent_live_adaptation.down.sql

create or replace function public.topic_too_recent(p_work jsonb, p_auto jsonb default null)
returns boolean
language sql
stable
set search_path to 'public'
as $function$
  select coalesce(
    coalesce(p_auto->>'src', '') not in ('prod', 'cast_signal', 'scout')
    and coalesce((p_auto->>'recent_ok')::boolean, false) = false
    and (
      (p_work->>'kind' in ('영화', '드라마')
        and case
          when coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date', '') ~ '^\d{4}-\d{2}-\d{2}'
            then left(coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date'), 10)::date > (now() - interval '24 months')::date
          when coalesce(p_work->>'year', '') ~ '^\d{4}'
            then left(p_work->>'year', 4)::int >= extract(year from now())::int - 1
          else false
        end)
      or (coalesce(p_work->'live'->>'date', '') ~ '^\d{4}-\d{2}-\d{2}'
        and left(p_work->'live'->>'date', 10)::date > (now() - interval '24 months')::date)
    ), false)
$function$;

create or replace function public.topic_recent_until(p_work jsonb)
returns date
language sql
stable
set search_path to 'public'
as $function$
  select greatest(
    case
      when coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date', '') ~ '^\d{4}-\d{2}-\d{2}'
        then (left(coalesce(p_work->>'date', p_work->>'release_date', p_work->>'first_air_date'), 10)::date + interval '24 months')::date
      when coalesce(p_work->>'year', '') ~ '^\d{4}'
        then make_date(left(p_work->>'year', 4)::int + 2, 1, 1)
    end,
    case when coalesce(p_work->'live'->>'date', '') ~ '^\d{4}-\d{2}-\d{2}'
      then (left(p_work->'live'->>'date', 10)::date + interval '24 months')::date end)
$function$;

update topics set work = work || '{"live": {"title": "원피스 (넷플릭스 실사 시리즈 시즌 2)", "date": "2026-03-10"}}'::jsonb where id = 'aua21';
update topics set work = work || '{"live": {"title": "젤다의 전설 (실사 영화, 2025-07 캐스팅 발표)", "date": "2027-04-30"}}'::jsonb where id = 'aug405460';

update topics t set
  auto = coalesce(t.auto, '{}'::jsonb) || jsonb_build_object('status', 'excluded',
    'hide', jsonb_build_object('reason', 'too_recent', 'at', now(), 'until', public.topic_recent_until(t.work),
      'prev_status', t.auto->>'status', 'prev_opens_at', t.opens_at, 'prev_closes_at', t.closes_at)),
  opens_at = '2099-01-01 00:00:00+00', closes_at = '2099-01-15 00:00:00+00'
where t.id in ('aua21', 'aug405460') and t.closed_at is null and t.settled_at is null
  and coalesce(t.auto->>'status', '') not in ('rejected', 'excluded')
  and public.topic_too_recent(t.work, t.auto);

update pm_market m set
  ref = coalesce(m.ref, '{}'::jsonb) || jsonb_build_object('hide_prev', jsonb_build_object('status', m.status, 'closes_at', m.closes_at, 'at', now())),
  status = 'draft'
from topics t
where t.id = m.topic_id and m.status = 'open' and t.id in ('aua21', 'aug405460')
  and t.auto->'hide'->>'reason' = 'too_recent';
