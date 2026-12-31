-- 12/30 PT David "새롭게 작업한 포스트와 댓글을 다시 운영툴에서 승인하게": 편성표 글을 미리 승인할 수 있게 함
-- sns_post.post_at이 있으면 승인해도 그 시각까지 기다렸다가 올라감(없으면 지금처럼 바로). 승인 없이는 여전히 아무것도 올라가지 않음
alter table sns_post add column if not exists post_at timestamptz;
create table if not exists backup.fndefs_20261231_postat as
  select proname, pg_get_functiondef(oid) def from pg_proc where pronamespace = 'public'::regnamespace and proname in ('_sns_approve', 'sns_claim', 'sns_sweep', 'admin_sns_set', 'sns_plan_today');
revoke all on backup.fndefs_20261231_postat from public, anon, authenticated;

do $m$
declare x record; d text;
begin
  for x in select * from (values
    ('_sns_approve', 'if a then perform _cron_call(''snspost''', 'if a and (s.post_at is null or s.post_at <= now()) then perform _cron_call(''snspost'''),
    ('sns_claim', 'where status = ''approved'' and auto and (p_id is null or id = p_id)', 'where status = ''approved'' and auto and (post_at is null or post_at <= now()) and (p_id is null or id = p_id)'),
    ('sns_claim', 'if s.approved_at < now() - interval ''6 hours'' then', 'if greatest(s.approved_at, s.post_at) < now() - interval ''6 hours'' then'),
    ('sns_sweep', 'where status = ''approved'' and auto and approved_at < now() - interval ''2 minutes''', 'where status = ''approved'' and auto and approved_at < now() - interval ''2 minutes'' and (post_at is null or post_at <= now())'),
    ('admin_sns_set', 'if s.status = ''approved'' and s.auto and s.approved_at > now() - interval ''2 minutes'' then', 'if s.status = ''approved'' and s.auto and (s.post_at is null or s.post_at <= now()) and greatest(s.approved_at, s.post_at) > now() - interval ''2 minutes'' then'),
    ('sns_plan_today', '(status = ''draft'' or not p_go and status = ''held'')', '(status in (''draft'', ''approved'', ''posting'', ''posted'') or not p_go and status = ''held'')')
  ) v(fn, a, b) loop
    d := pg_get_functiondef((select oid from pg_proc where pronamespace = 'public'::regnamespace and proname = x.fn));
    if position(x.a in d) = 0 then raise exception '% 정의가 예상과 달라요', x.fn; end if;
    execute replace(d, x.a, x.b);
  end loop;
end $m$;

-- 편성한 글을 승인 칸으로. 올라가는 시각은 편성한 날 18:30(PT), 같은 채널의 둘째 글은 한 시간 뒤
create or replace function sns_plan_open(p_days date[]) returns int language plpgsql security definer set search_path = public as $$
declare q sns_plan; i bigint; k int; n int := 0; ch text[];
begin
  for q in select * from sns_plan where day = any(p_days) and status = 'planned' order by day loop
    ch := '{}';
    foreach i in array q.posts loop
      select array_length(array_positions(ch, channel), 1) into k from sns_post where id = i;
      update sns_post set status = 'draft', skip_why = null, post_at = ((q.day + time '18:30') at time zone 'America/Los_Angeles') + make_interval(hours => coalesce(k, 0)),
        expires_at = ((q.day + 1 + time '18:30') at time zone 'America/Los_Angeles'), src = src || jsonb_build_object('slot', q.kind, 'plan', q.day), updated_at = now()
        where id = i and status = 'held' and _sns_ready(need) and (topic_id is null or topic_open(topic_id));
      if found then n := n + 1; end if;
      ch := ch || (select channel from sns_post where id = i);
    end loop;
    update sns_plan set status = 'released', updated_at = now() where day = q.day;
  end loop;
  return n;
end $$;
revoke all on function sns_plan_open(date[]) from public, anon, authenticated;
grant execute on function sns_plan_open(date[]) to service_role;
