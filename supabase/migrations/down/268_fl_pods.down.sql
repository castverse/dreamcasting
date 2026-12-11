-- 268 되돌리기: 스위치 끄기, cron과 트리거 제거, 바꾼 함수 4개(fl_rank, fl_team, fl_add, fl_settle)를 268 전 정의로, 새 함수와 표 제거
-- 새 표는 지우기 전에 backup 스키마로 복사(조 대화, 소식 점수 기록 보존). 이미 준 조 1위 포인트는 되돌리지 않음(point_log 기록 그대로)
update app_config set v = '{"on": false}'::jsonb where k = 'fl_league';
select cron.unschedule('dc-fl-weekly') where exists (select 1 from cron.job where jobname = 'dc-fl-weekly');
select cron.unschedule('dc-fl-spot') where exists (select 1 from cron.job where jobname = 'dc-fl-spot');
drop trigger if exists fl_pick_pod on public.fl_pick;
drop trigger if exists fl_signal_pts on public.cast_signal;

create or replace function public.fl_rank(r integer)
 returns table(user_id uuid, rk bigint, pts integer, fans integer, votes integer, wins integer)
 language sql stable security definer set search_path to 'public' as $function$
  with s as (select * from fl_scores(r)),
  f as (select user_id, max(added_at) full_at from fl_pick where round = r and dropped_at is null group by user_id having count(*) >= 5)
  select s.user_id, rank() over (order by 2 * s.votes + s.wins + 5 * s.fans desc, s.fans desc, s.votes desc, s.wins desc, f.full_at),
    2 * s.votes + s.wins + 5 * s.fans, s.fans, s.votes, s.wins
  from s join f on f.user_id = s.user_id
$function$;

create or replace function public.fl_team(uid uuid, r integer)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with k as (select fl_parts(person_id, greatest(added_at, fl_starts(r)), least(coalesce(dropped_at, now()), fl_starts(r + 1))) x
             from fl_pick where round = r and user_id = uid),
  s as (select coalesce(sum((x->>'votes')::int), 0) v, coalesce(sum((x->>'wins')::int), 0) w, coalesce(sum((x->>'fans')::int), 0) f from k)
  select jsonb_build_object('pts', 2 * v + w + 5 * f, 'votes', v, 'wins', w, 'fans', f,
    'full', (select count(*) from fl_pick where round = r and user_id = uid and dropped_at is null) >= 5,
    'full_at', (select max(added_at) from fl_pick where round = r and user_id = uid and dropped_at is null)) from s
$function$;

create or replace function public.fl_add(pid bigint)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); c int; used int; n int; adds int;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 영입해 주세요'; end if;
  perform fl_prices(r);
  select cost into c from fl_price where round = r and person_id = pid;
  if c is null or not fl_eligible(pid) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from people where id = pid and (coalesce(blocked, false) or died is not null)) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from fl_pick where round = r and user_id = u and person_id = pid and dropped_at is null) then raise exception '이미 내 팀에 있어요'; end if;
  select count(*), coalesce(sum(cost), 0) into n, used from fl_pick where round = r and user_id = u and dropped_at is null;
  if n >= 5 then raise exception '팀은 5명까지예요. 먼저 한 명을 내보내 주세요'; end if;
  if used + c > 100 then raise exception '캐스팅 비용이 모자라요. 남은 예산 %', 100 - used; end if;
  if wk >= 2 then
    select count(*) into adds from fl_pick where round = r and user_id = u and added_at >= season_starts(season_no(now()));
    if adds >= 1 then raise exception '2주차부터는 한 주에 한 명만 새로 영입할 수 있어요'; end if;
  end if;
  insert into fl_pick(round, user_id, person_id, cost) values (r, u, pid, c);
  return fl_me();
end $function$;

create or replace function public.fl_settle(r integer)
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare n int; cut int; x record; k text; amt int; c int := 0;
begin
  if now() < fl_starts(r + 1) then return 0; end if;
  if exists (select 1 from fl_honor where round = r) then return 0; end if;
  select count(*) into n from fl_rank(r);
  if n = 0 then return 0; end if;
  cut := greatest(1, ceil(n * 0.1)::int);
  for x in select * from fl_rank(r) order by rk loop
    k := case when x.rk = 1 then 'win' when x.rk <= cut then 'top' else 'finish' end;
    amt := case k when 'win' then 300 when 'top' then 150 else 30 end;
    insert into fl_honor(round, user_id, kind, rank, pts) values (r, x.user_id, k, x.rk, x.pts) on conflict do nothing;
    perform award(x.user_id, amt, '판타지 캐스팅 리그 라운드 ' || r || case k when 'win' then ' 우승' when 'top' then ' 상위 10%' else ' 완주' end, 'fl:' || r);
    c := c + 1;
  end loop;
  return c;
end $function$;

select backup_table(t) from unnest(array['fl_pod', 'fl_pod_member', 'fl_pod_msg', 'fl_pod_report', 'fl_week', 'fl_card', 'fl_news_pts']) t
  where to_regclass('public.' || t) is not null;
drop function if exists public.fl_league_set(boolean);
drop function if exists public.fl_pod_me();
drop function if exists public.fl_pod_say(text);
drop function if exists public.fl_pod_report(bigint);
drop function if exists public.fl_card_use(text);
drop function if exists public.fl_week_digest();
drop function if exists public.fl_spotlight(int);
drop function if exists public.fl_pod_fill(int);
drop function if exists public.fl_extra(uuid, int);
drop function if exists public._fl_signal_pts();
drop function if exists public._fl_pick_pod();
drop function if exists public._fl_pod_join(int, uuid);
drop table if exists public.fl_news_pts, public.fl_card, public.fl_week, public.fl_pod_report, public.fl_pod_msg, public.fl_pod_member, public.fl_pod;
drop function if exists public._fl_since();
drop function if exists public._fl_on();
delete from app_config where k = 'fl_league';
