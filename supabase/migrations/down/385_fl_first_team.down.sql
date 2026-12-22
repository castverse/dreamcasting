-- 385 되돌리기: 2주차부터 빈자리든 교체든 한 주에 한 명(라운드 시작일 기준). 화면은 adds_left만 읽으므로 그대로 두어도 됨
create or replace function public.fl_add(pid bigint)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); c int; used int; n int; adds int;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 영입해 주세요'; end if;
  perform fl_prices(r);
  select cost into c from fl_price where round = r and person_id = pid;
  if c is null or not fl_eligible(pid) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from people where id = pid and (coalesce(blocked, false) or died is not null)) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from fl_pick where round = r and user_id = u and person_id = pid and dropped_at is null) then raise exception '이미 내 팀에 있어요'; end if;
  select count(*), coalesce(sum(cost), 0) into n, used from fl_pick where round = r and user_id = u and dropped_at is null;
  if n >= 5 then raise exception '팀은 5명까지예요. 먼저 한 자리를 비워 주세요'; end if;
  if used + c > 100 then raise exception '섭외 예산이 모자라요. 남은 예산 %', 100 - used; end if;
  if wk >= 2 and not (_fl_on() and exists (select 1 from fl_card where round = r and user_id = u and kind = 'wildcard' and season = season_no(now()))) then
    select count(*) into adds from fl_pick where round = r and user_id = u and added_at >= season_starts(season_no(now()));
    if adds >= 1 then raise exception '2주차부터는 한 주에 한 명만 새로 영입할 수 있어요'; end if;
  end if;
  insert into fl_pick(round, user_id, person_id, cost) values (r, u, pid, c);
  return fl_me();
end $function$;
create or replace function public.fl_card_use(p_kind text)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4);
begin
  if not _fl_on() then raise exception '지금은 카드를 쓸 수 없어요'; end if;
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_kind not in ('rookie', 'wildcard') then raise exception '없는 카드예요'; end if;
  if p_kind = 'wildcard' and wk <= 1 then raise exception '1주차에는 영입이 자유로워요. 전원 교체 카드는 2주차부터 쓸 수 있어요'; end if;
  if not exists (select 1 from fl_pick where round = r and user_id = u) then raise exception '배우를 먼저 영입해 주세요'; end if;
  insert into fl_card(round, user_id, kind, season) values (r, u, p_kind, season_no(now())) on conflict do nothing;
  if not found then raise exception '이번 라운드에 이미 쓴 카드예요'; end if;
  return fl_pod_me();
end $function$;
create or replace function public.fl_me()
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); used int; adds int; tm jsonb; rk bigint; teams int;
begin
  if u is null then return null; end if;
  select coalesce(sum(cost), 0) into used from fl_pick where round = r and user_id = u and dropped_at is null;
  select count(*) into adds from fl_pick where round = r and user_id = u and wk >= 2 and added_at >= season_starts(season_no(now()));
  tm := fl_team(u, r);
  select count(*) into teams from fl_rank(r);
  select x.rk into rk from fl_rank(r) x where x.user_id = u;
  return jsonb_build_object('round', r, 'week', wk, 'starts', fl_starts(r), 'ends', fl_starts(r + 1), 'budget', 100, 'used', used,
    'adds_left', case when wk <= 1 then null else greatest(0, 1 - adds) end, 'total', (tm->>'pts')::int, 'parts', tm,
    'picks', coalesce((select jsonb_agg(jsonb_build_object('pid', k.person_id, 'name', p.name, 'cost', k.cost, 'at', k.added_at,
        'pts', fl_pp(k.person_id, greatest(k.added_at, fl_starts(r)), least(now(), fl_starts(r + 1)))) order by k.cost desc, k.added_at)
      from fl_pick k join people p on p.id = k.person_id where k.round = r and k.user_id = u and k.dropped_at is null), '[]'::jsonb),
    'rank', rk, 'teams', teams, 'boost', (select b.person_id from fl_boost b where b.round = r and b.user_id = u and b.season = season_no(now())), 'top10', greatest(1, ceil(teams * 0.1)::int));
end $function$;
drop function if exists public._fl_add_state(uuid, int);
