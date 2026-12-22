-- 382 열린 판 30개 안팎 유지, 종류마다 3개 이상 (David 12/22 결정)
-- 매일 0시 5분(한국 시간) dc_round_tick이 마감된 판을 정산한 뒤, 하루 3개 대신 모자란 만큼 예전 판을 새 회차로 다시 엽니다.
-- 하루 안에 마감될 판은 세지 않습니다. 끄기: update app_config set v = v || '{"on":false}' where k = 'round_fill' (예전처럼 하루 per_day개)
-- skip: 사람이 후보를 다시 봐야 해서 자동으로 열지 않는 판(후보 대부분이 성우인 일본판 네 개). max_day는 한 번 실행할 때의 상한
insert into app_config(k, v) values ('round_fill',
  '{"on":true,"total":30,"min":3,"max_day":12,"skip":["aut60957","aut67915","aut136283","aut65143"]}'::jsonb)
on conflict (k) do nothing;

-- 다시 열 판 하나. 3개가 안 되는 종류를 먼저, 그다음 전체가 모자라면 가장 적은 종류에서.
-- 같은 제목이 이미 열려 있으면 뒤로, 덜 열린 판과 화제성 높은 판 먼저.
create or replace function public._round_next(p_total int, p_min int, p_skip jsonb)
returns text language sql stable security definer set search_path to 'public' as $$
  with op as (
    select cat, title from topics
     where closed_at is null and opens_at <= now() and closes_at > now() + interval '1 day'),
  el as (
    select t.id, t.title, t.season, t.buzz, t.closed_at, (select count(*) from op where op.cat = t.cat) n
      from topics t
     where t.closed_at is not null and t.settled_at is not null and t.closed_at <= now() - interval '2 days'
       and t.closes_at < now() + interval '200 days' and (t.opens_at is null or t.opens_at <= now())
       and coalesce(t.auto->>'status', '') not in ('pending', 'rejected', 'excluded')
       and not coalesce(p_skip, '[]'::jsonb) ? t.id
       and not public.topic_too_recent(t.work, t.auto) and not public.topic_remake_recent(t.cat, t.work, t.auto)
       -- 보도로 마감됐지만 결과 발표 전인 배역이 있으면 표를 보관소로 옮기지 않게 기다림
       and not exists (select 1 from roles r where r.topic_id = t.id and r.stage = 'cast' and r.close_sid is not null
                          and not exists (select 1 from cast_reveal c where c.role_id = r.id))
       and exists (select 1 from roles r where r.topic_id = t.id and r.slot is not null and r.stage in ('dream', 'rumor')
                      and (select count(*) from candidates c where c.role_id = r.id and c.in_set) >= 3))
  select id from el
   where n < p_min or (select count(*) from op) < p_total
   order by n, exists (select 1 from op where op.title = el.title), season, buzz desc nulls last, closed_at, id
   limit 1 $$;
revoke all on function public._round_next(int, int, jsonb) from public, anon, authenticated;

create or replace function public.dc_round_tick(per_day integer default 3)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare tid text; settled text[] := '{}'; opened text[] := '{}'; today_n int; cfg jsonb; fill boolean; lim int;
begin
  perform pg_advisory_xact_lock(hashtext('dc_round_tick'));
  for tid in select id from topics where settled_at is null and closes_at <= now()
      and (opens_at is null or opens_at <= now()) and coalesce(auto->>'status', '') not in ('pending', 'rejected', 'excluded')
      order by closes_at loop
    perform dc_round_settle(tid); settled := settled || tid;
  end loop;
  select v into cfg from app_config where k = 'round_fill';
  fill := coalesce((cfg->>'on')::boolean, false);
  if fill then lim := coalesce((cfg->>'max_day')::int, 12);
  else
    select count(*) into today_n from topics where opens_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul' and opens_at <= now();
    lim := greatest(per_day - today_n, 0);
  end if;
  while coalesce(array_length(opened, 1), 0) < lim loop
    if fill then
      tid := _round_next(coalesce((cfg->>'total')::int, 30), coalesce((cfg->>'min')::int, 3), cfg->'skip');
    else
      select id into tid from topics where closed_at is not null and settled_at is not null and closed_at <= now() - interval '2 days'
        and closes_at < now() + interval '200 days'
        and (opens_at is null or opens_at <= now()) and coalesce(auto->>'status', '') not in ('pending', 'rejected', 'excluded')
        and not public.topic_too_recent(work, auto)
        order by closed_at limit 1;
    end if;
    exit when tid is null;
    insert into votes_archive(user_id, role_id, candidate_id, weight, created_at, season)
      select v.user_id, v.role_id, v.candidate_id, v.weight, v.created_at, t.season from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id where r.topic_id = tid;
    delete from votes v using roles r where r.id = v.role_id and r.topic_id = tid;
    update topics set season = season + 1, opens_at = now(), closes_at = now() + interval '7 days', closed_at = null, settled_at = null where id = tid;
    opened := opened || tid;
  end loop;
  perform fl_settle_due();
  return jsonb_build_object('settled', settled, 'opened', opened);
end $function$;
