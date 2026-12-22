-- 촉 A안(12/22 David): 포인트가 없는 사람의 하루 무료 촉(app_config pm_free, 처음엔 꺼짐).
-- 되돌리기는 화면이 6초 뒤에 거는 방식이라 서버에서 지우는 것이 없음(src/live_ckf3.js)
alter table public.pm_bet add column if not exists free boolean not null default false;
insert into public.app_config(k, v) values ('pm_free', '{"on": false, "n": 3}') on conflict (k) do nothing;

-- 오늘(한국 날짜) 남은 무료 촉. 꺼져 있으면 0
create or replace function public._pm_free_left(u uuid) returns integer
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select case when (c.v->>'on')::boolean then greatest(0, coalesce((c.v->>'n')::int, 0)
      - (select count(*) from pm_bet b where b.user_id = u and b.free and b.created_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')::int)
    else 0 end from app_config c where c.k = 'pm_free'), 0)
$$;
revoke all on function public._pm_free_left(uuid) from public, anon, authenticated;

-- 화면용: 스위치, 하루 횟수, 오늘 남은 횟수(비로그인은 하루 횟수 그대로)
create or replace function public.pm_free_state() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('on', coalesce((v->>'on')::boolean, false), 'n', coalesce((v->>'n')::int, 0),
    'left', case when auth.uid() is null then case when (v->>'on')::boolean then coalesce((v->>'n')::int, 0) else 0 end else _pm_free_left(auth.uid()) end)
  from app_config where k = 'pm_free'
$$;
revoke all on function public.pm_free_state() from public;
grant execute on function public.pm_free_state() to anon, authenticated;

create or replace function public.pm_bet_place(mid bigint, side text, stake integer)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); m pm_market; pts int; sa int; sb int; fr boolean := false; st int := stake;
begin
  if u is null or not exists(select 1 from profiles where id = u) then raise exception '로그인이 필요해요'; end if;
  if side not in ('a','b') or stake not in (10,30,50) then raise exception '예측 값이 올바르지 않아요'; end if;
  select * into m from pm_market where id = mid;
  if m.id is null or m.status <> 'open' or m.closes_at <= now() then raise exception '이미 마감된 예측이에요'; end if;
  select points into pts from profiles where id = u for update;
  if exists(select 1 from pm_bet where market_id = mid and user_id = u) then raise exception '이 대결은 이미 예측했어요'; end if;
  pts := coalesce(pts, 0);
  if pts < 10 and _pm_free_left(u) > 0 then fr := true; st := 10;
  elsif pts < stake then raise exception '포인트가 모자라요. 투표와 VS로 포인트를 모아 주세요'; end if;
  insert into pm_bet(market_id, user_id, side, stake, free) values (mid, u, side, st, fr);
  if not fr then perform award(u, -st, '민심 픽 예측', 'pm:' || mid); pts := pts - st; end if;
  select coalesce(sum(b.stake) filter (where b.side='a'),0), coalesce(sum(b.stake) filter (where b.side='b'),0) into sa, sb from pm_bet b where b.market_id = mid;
  return jsonb_build_object('sa', sa, 'sb', sb, 'points', pts, 'stake', st, 'free', fr, 'free_left', _pm_free_left(u));
end $function$;

-- 무료로 건 촉이 무효가 되면 돌려줄 포인트가 없음(그 밖은 그대로). 내 촉 목록에는 무료 표시
do $do$
declare d text; o text;
begin
  d := pg_get_functiondef('public.pm_settle()'::regprocedure);
  if position('b.free' in d) = 0 then
    o := d;
    d := replace(d, 'set result = ''void'', payout = b.stake where', 'set result = ''void'', payout = case when b.free then 0 else b.stake end where');
    d := replace(d, 'perform award(b.user_id, b.stake, ''민심 픽 무효, 돌려받음'', ''pmv:'' || m.id);', 'if not b.free then perform award(b.user_id, b.stake, ''민심 픽 무효, 돌려받음'', ''pmv:'' || m.id); end if;');
    if length(d) - length(o) <> length('case when b.free then 0 else  end') + length('if not b.free then  end if;') then raise exception 'pm_settle 모양이 달라 고치지 않음 %', length(d) - length(o); end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.pm_mine()'::regprocedure);
  if position('b.free' in d) = 0 then
    o := d; d := replace(d, '''stake'', b.stake, ''result''', '''stake'', b.stake, ''free'', b.free, ''result''');
    if d = o then raise exception 'pm_mine 모양이 달라 고치지 않음'; end if;
    execute d;
  end if;
end $do$;
