-- 12/23 전체 QA: 지인 테스트 전에 고치는 서버 부분. 서버에 지금 들어 있는 정의를 읽어 필요한 줄만 바꿈(다른 채팅의 수정이 사라지지 않게)
-- 1) VS 한판이 마감 시각이 지난 판을 내지 않음
-- 2) 배역 촉은 스위치(app_config pm_role: on, min)로 켜고 끔. 끄면 새로 걸 목록에서만 빠지고, 이미 건 촉은 그대로 정산됨
-- 3) 판이 다시 열려도 내가 던진 표 수가 줄지 않음(지난 회차 votes_archive 포함)
insert into app_config(k,v) values ('pm_role','{"on":false,"min":10}') on conflict (k) do nothing;

create or replace function public._fn_patch(fn regprocedure, a text, b text) returns void language plpgsql as $f$
declare d text := pg_get_functiondef(fn); n int;
begin
  if position(b in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, a, ''))) / length(a);
  if n <> 1 then raise exception '% 바꿀 줄이 %곳', fn, n; end if;
  execute replace(d, a, b);
end $f$;
revoke all on function public._fn_patch(regprocedure, text, text) from public, anon, authenticated;

select _fn_patch('public.vs_pair(text,text,bigint[])', 'where t.closed_at is null and t.opens_at <= now() and r.stage',
  'where t.closed_at is null and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()) and r.stage');
select _fn_patch('public.pm_feed(integer)', $a$and (pm.kind <> 'role' or t0.closed_at is null)$a$,
  $b$and (pm.kind <> 'role' or (t0.closed_at is null and coalesce((select (v->>'on')::boolean from app_config where k = 'pm_role'), true)))$b$);
select _fn_patch('public.actor_links(bigint)', $a$from pm_market m where m.status = 'open' and (m.closes_at$a$,
  $b$from pm_market m where m.status = 'open' and (m.kind <> 'role' or coalesce((select (v->>'on')::boolean from app_config where k = 'pm_role'), true)) and (m.closes_at$b$);
select _fn_patch('public.pm_settle()', 'mn := 10;', $b$mn := coalesce((select (v->>'min')::int from app_config where k = 'pm_role'), 10);$b$);
select _fn_patch('public.user_page(text)', $a$'votes', (select count(*) from vv), 'decided'$a$,
  $b$'votes', (select count(*) from vv) + (select count(*) from votes_archive va where va.user_id = u), 'decided'$b$);
drop function public._fn_patch(regprocedure, text, text);
