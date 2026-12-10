-- 250 되돌리기: 트리거와 판정 함수를 지우고 auto_queue, auto_approve, dc_round_tick을 249 이전 정의로, 숨긴 판은 이전 값으로 되돌림
drop trigger if exists topics_recent_guard on public.topics;
drop function if exists public._topics_recent_guard();

-- 숨긴 촉 되돌리기
update pm_market m set status = m.ref->'hide_prev'->>'status', closes_at = (m.ref->'hide_prev'->>'closes_at')::timestamptz, ref = m.ref - 'hide_prev'
where m.ref ? 'hide_prev' and m.status = 'draft';

-- 다시 숨긴 반려 초안의 hide 기록만 지움(아래 reopen_fix 되돌리기는 따로)
update topics t set auto = t.auto - 'hide' where t.auto->'hide'->>'keep_status' = 'true';

-- 최근 원작이라 숨긴 판 되돌리기(원래 auto가 비어 있던 판은 null로)
update topics t set
  opens_at = (t.auto->'hide'->>'prev_opens_at')::timestamptz,
  closes_at = (t.auto->'hide'->>'prev_closes_at')::timestamptz,
  auto = nullif((t.auto - 'hide' - 'status') || case when t.auto->'hide'->>'prev_status' is null then '{}'::jsonb else jsonb_build_object('status', t.auto->'hide'->>'prev_status') end, '{}'::jsonb)
where t.auto->'hide'->>'reason' = 'too_recent';

-- 다시 숨긴 반려 초안 되돌리기(회차 돌리기 문제가 다시 생기므로 보통은 하지 않음)
update topics t set
  opens_at = (t.auto->'reopen_fix'->>'prev_opens_at')::timestamptz, closed_at = null, settled_at = null,
  auto = t.auto - 'reopen_fix'
where t.auto ? 'reopen_fix';

CREATE OR REPLACE FUNCTION public.auto_queue()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform op_check();
  return coalesce((select jsonb_agg(x order by x->>'at' desc) from (
    select jsonb_build_object('id', t.id, 'title', t.title, 'info', t.info, 'cat', t.cat, 'poster', t.work->>'poster', 'auto', t.auto, 'at', t.auto->>'at',
      'roles', (select jsonb_agg(jsonb_build_object('rid', r.id, 'ch', r.ch, 'orig', r.orig, 'slot', r.slot,
        'cands', (select jsonb_agg(c.name order by c.id) from candidates c where c.role_id = r.id and coalesce(c.in_set, true))) order by r.pos)
        from roles r where r.topic_id = t.id)) x
    from topics t where t.auto->>'status' = 'pending') s), '[]'::jsonb);
end $function$;

CREATE OR REPLACE FUNCTION public.auto_approve(tid text, days integer DEFAULT 7)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform op_check();
  update topics set opens_at = now(), closes_at = now() + make_interval(days => greatest(1, least(days, 30))),
    auto = auto || jsonb_build_object('status', 'approved', 'decided_at', now())
  where id = tid and auto->>'status' = 'pending';
  if not found then raise exception '대기 중인 판이 아니에요'; end if;
end $function$;

CREATE OR REPLACE FUNCTION public.dc_round_tick(per_day integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare tid text; settled text[] := '{}'; opened text[] := '{}'; today_n int;
begin
  for tid in select id from topics where settled_at is null and closes_at <= now() order by closes_at loop
    perform dc_round_settle(tid); settled := settled || tid;
  end loop;
  select count(*) into today_n from topics where opens_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul' and opens_at <= now();
  for tid in select id from topics where closed_at is not null and settled_at is not null and closed_at <= now() - interval '2 days'
      and closes_at < now() + interval '200 days' order by closed_at limit greatest(per_day - today_n, 0) loop
    insert into votes_archive(user_id, role_id, candidate_id, weight, created_at, season)
      select v.user_id, v.role_id, v.candidate_id, v.weight, v.created_at, t.season from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id where r.topic_id = tid;
    delete from votes v using roles r where r.id = v.role_id and r.topic_id = tid;
    update topics set season = season + 1, opens_at = now(), closes_at = now() + interval '7 days', closed_at = null, settled_at = null where id = tid;
    opened := opened || tid;
  end loop;
  perform fl_settle_due();
  return jsonb_build_object('settled', settled, 'opened', opened);
end $function$;

drop function if exists public.topic_recent_until(jsonb);
drop function if exists public.topic_too_recent(jsonb, jsonb);
