-- 382 되돌리기: 하루 3개씩만 다시 여는 예전 방식. 이미 다시 연 판은 그대로 마감일까지 열려 있음
create or replace function public.dc_round_tick(per_day integer default 3)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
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
drop function if exists public._round_next(int, int, jsonb);
-- app_config round_fill 줄은 남겨 둠(예전 함수는 읽지 않음)
