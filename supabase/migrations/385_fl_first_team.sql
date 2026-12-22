-- 385 리그 첫 팀 채우기 제한 풀기 (2026-12-22 David 승인)
-- 라운드 안에서 처음 5명을 채울 때까지는 몇 주차든 제한 없이 영입하고, 완성한 뒤 교체만 한 주에 한 명.
-- 예산 100과 5명 한도는 그대로. 뺀 배우가 번 점수도 팀 점수에 남으므로(fl_team), 4명만 두고 계속 갈아타지 못하게
-- 2주차부터 완성 전에 자리를 비운 횟수가 5번이 되면 그때부터는 한 주에 한 명.

create or replace function public._fl_add_state(u uuid, r int)
 returns table(free boolean, adds int, done boolean)
 language sql stable security definer set search_path to 'public'
as $function$
  with k as (select added_at, dropped_at from fl_pick where round = r and user_id = u),
  c as (select min(a.added_at) t5 from k a
         where (select count(*) from k b where b.added_at <= a.added_at and (b.dropped_at is null or b.dropped_at > a.added_at)) >= 5),
  w as (select now() < fl_starts(r) + interval '7 days' first_wk, season_starts(season_no(now())) ws)
  select w.first_wk or (c.t5 is null and (select count(*) from k where dropped_at >= fl_starts(r) + interval '7 days') < 5),
         (select count(*)::int from k where added_at >= w.ws and (c.t5 is null or added_at > c.t5)),
         c.t5 is not null
  from c, w
$function$;
revoke all on function public._fl_add_state(uuid, int) from public, anon, authenticated;

create or replace function public.fl_add(pid bigint)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare u uuid := auth.uid(); r int := fl_round(); c int; used int; n int; st record;
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인하고 영입해 주세요'; end if;
  perform fl_prices(r);
  select cost into c from fl_price where round = r and person_id = pid;
  if c is null or not fl_eligible(pid) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from people where id = pid and (coalesce(blocked, false) or died is not null)) then raise exception '지금 영입할 수 있는 배우가 아니에요'; end if;
  if exists (select 1 from fl_pick where round = r and user_id = u and person_id = pid and dropped_at is null) then raise exception '이미 내 팀에 있어요'; end if;
  select count(*), coalesce(sum(cost), 0) into n, used from fl_pick where round = r and user_id = u and dropped_at is null;
  if n >= 5 then raise exception '팀은 5명까지예요. 먼저 한 자리를 비워 주세요'; end if;
  if used + c > 100 then raise exception '예산이 모자라요. 남은 예산 %', 100 - used; end if;
  select * into st from _fl_add_state(u, r);
  if not st.free and st.adds >= 1
     and not (_fl_on() and exists (select 1 from fl_card where round = r and user_id = u and kind = 'wildcard' and season = season_no(now()))) then
    if st.done then raise exception '팀을 완성한 뒤에는 한 주에 한 명만 바꿀 수 있어요. 다음 주 월요일에 다시 영입할 수 있어요'; end if;
    raise exception '자리를 다섯 번 비워서 이제 한 주에 한 명만 영입할 수 있어요. 다음 주 월요일에 다시 영입할 수 있어요';
  end if;
  insert into fl_pick(round, user_id, person_id, cost) values (r, u, pid, c);
  return fl_me();
end $function$;

-- adds_left: 1주차는 예전처럼 null, 첫 팀을 채우는 중이면 빈자리 수, 그 밖에는 이번 주 남은 교체 수(0 또는 1). free, done은 새 칸
create or replace function public.fl_me()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare u uuid := auth.uid(); r int := fl_round(); wk int := season_no(now()) - (4 * fl_round() - 4); used int; n int; st record; tm jsonb; rk bigint; teams int;
begin
  if u is null then return null; end if;
  select count(*), coalesce(sum(cost), 0) into n, used from fl_pick where round = r and user_id = u and dropped_at is null;
  select * into st from _fl_add_state(u, r);
  tm := fl_team(u, r);
  select count(*) into teams from fl_rank(r);
  select x.rk into rk from fl_rank(r) x where x.user_id = u;
  return jsonb_build_object('round', r, 'week', wk, 'starts', fl_starts(r), 'ends', fl_starts(r + 1), 'budget', 100, 'used', used,
    'adds_left', case when wk <= 1 then null when st.free then 5 - n else greatest(0, 1 - st.adds) end, 'free', st.free, 'done', st.done,
    'total', (tm->>'pts')::int, 'parts', tm,
    'picks', coalesce((select jsonb_agg(jsonb_build_object('pid', k.person_id, 'name', p.name, 'cost', k.cost, 'at', k.added_at,
        'pts', fl_pp(k.person_id, greatest(k.added_at, fl_starts(r)), least(now(), fl_starts(r + 1)))) order by k.cost desc, k.added_at)
      from fl_pick k join people p on p.id = k.person_id where k.round = r and k.user_id = u and k.dropped_at is null), '[]'::jsonb),
    'rank', rk, 'teams', teams, 'boost', (select b.person_id from fl_boost b where b.round = r and b.user_id = u and b.season = season_no(now())), 'top10', greatest(1, ceil(teams * 0.1)::int));
end $function$;

-- 영입이 자유로운 동안에는 전원 교체 카드를 헛되이 쓰지 않게 막음
create or replace function public.fl_card_use(p_kind text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare u uuid := auth.uid(); r int := fl_round();
begin
  if not _fl_on() then raise exception '지금은 카드를 쓸 수 없어요'; end if;
  if u is null then raise exception '로그인이 필요해요'; end if;
  if p_kind not in ('rookie', 'wildcard') then raise exception '없는 카드예요'; end if;
  if not exists (select 1 from fl_pick where round = r and user_id = u) then raise exception '배우를 먼저 영입해 주세요'; end if;
  if p_kind = 'wildcard' and (select free from _fl_add_state(u, r)) then raise exception '지금은 카드 없이도 자유롭게 영입할 수 있어요. 전원 교체 카드는 팀을 완성한 뒤 2주차부터 써요'; end if;
  insert into fl_card(round, user_id, kind, season) values (r, u, p_kind, season_no(now())) on conflict do nothing;
  if not found then raise exception '이번 라운드에 이미 쓴 카드예요'; end if;
  return fl_pod_me();
end $function$;
