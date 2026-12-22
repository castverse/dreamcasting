-- 되돌리기: 무료 촉 끄기(update app_config set v=v||'{"on":false}' where k='pm_free')만으로 대부분 충분.
-- 함수까지 되돌리려면 아래. pm_settle, pm_mine의 free 처리와 pm_bet.free 칸은 남겨도 해가 없음(지우지 않음)
update public.app_config set v = v || '{"on": false}' where k = 'pm_free';
drop function if exists public.pm_free_state();
create or replace function public.pm_bet_place(mid bigint, side text, stake integer)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); m pm_market; pts int; sa int; sb int;
begin
  if u is null or not exists(select 1 from profiles where id = u) then raise exception '로그인이 필요해요'; end if;
  if side not in ('a','b') or stake not in (10,30,50) then raise exception '예측 값이 올바르지 않아요'; end if;
  select * into m from pm_market where id = mid;
  if m.id is null or m.status <> 'open' or m.closes_at <= now() then raise exception '이미 마감된 예측이에요'; end if;
  if exists(select 1 from pm_bet where market_id = mid and user_id = u) then raise exception '이 대결은 이미 예측했어요'; end if;
  select points into pts from profiles where id = u;
  if coalesce(pts,0) < stake then raise exception '포인트가 모자라요. 투표와 VS로 포인트를 모아 주세요'; end if;
  insert into pm_bet(market_id, user_id, side, stake) values (mid, u, side, stake);
  perform award(u, -stake, '민심 픽 예측', 'pm:' || mid);
  select coalesce(sum(b.stake) filter (where b.side='a'),0), coalesce(sum(b.stake) filter (where b.side='b'),0) into sa, sb from pm_bet b where b.market_id = mid;
  return jsonb_build_object('sa', sa, 'sb', sb, 'points', pts - stake);
end $function$;
