-- 512 실화 판은 원작이 나온 지 10년이 지나면 열 수 있게 (12/30 David: "원작이 10년 이전에 나온거면 판으로 반영"). 308, 477의 15년을 바꿈
select public.backup_table('topics', $c$auto->>'status' = 'excluded'$c$);

create or replace function public.topic_remake_recent(p_cat text, p_work jsonb, p_auto jsonb default null::jsonb)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select coalesce((select case p_cat when 'bio' then coalesce((v->>'block_bio')::boolean, true) when 'k2' then coalesce((v->>'block_k2')::boolean, false) end
      from app_config where k = 'recent_origin'), p_cat = 'bio', false)
    and coalesce(p_cat in ('bio', 'k2')
    and coalesce(p_auto->>'src', '') not in ('prod', 'cast_signal', 'scout')
    and coalesce((p_auto->>'recent_ok')::boolean, false) = false
    and coalesce(p_work->>'year', '') ~ '^\d{4}'
    and left(p_work->>'year', 4)::int > extract(year from now())::int - 10, false)
$function$;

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
      'hide', jsonb_build_object('reason', 'remake_recent', 'at', now(), 'until', make_date(left(new.work->>'year', 4)::int + 10, 1, 1),
        'prev_status', new.auto->>'status', 'prev_opens_at', new.opens_at, 'prev_closes_at', new.closes_at));
    new.opens_at := '2099-01-01 00:00:00+00';
    new.closes_at := '2099-01-15 00:00:00+00';
  end if;
  return new;
end $function$;

-- 이제 기준을 넘은 판은 승인 대기로(공개는 운영자 승인). 예전 숨김 기록은 auto.unhid에
update public.topics set auto = (auto - 'hide') || jsonb_build_object('status', 'pending', 'unhid', auto->'hide', 'unhid_by', '512')
 where auto->>'status' = 'excluded' and cat = 'bio' and auto->'hide'->>'reason' = 'remake_recent' and not public.topic_remake_recent(cat, work, auto);

-- 아직 기준 안인 판은 다시 열 수 있는 날짜만 고침
update public.topics set auto = jsonb_set(auto, '{hide,until}', to_jsonb(make_date(left(work->>'year', 4)::int + 10, 1, 1)))
 where auto->>'status' = 'excluded' and cat = 'bio' and auto->'hide'->>'reason' = 'remake_recent';
