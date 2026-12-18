-- 356 게스트 오늘의 응원(12/17 David): 로그인 없이 보낸 응원도 서버 응원 숫자(오늘, 이번 주, 주간 랭킹)에 들어감
-- 부풀리기 막기: 방문 번호마다 배우당 하루 1번, 같은 IP에서 배우당 하루 3번, IP당 하루 30번(api_tick, IP는 따로 저장하지 않음)
-- QA 방문 번호(qa_)는 저장하지만 숫자에서 뺌. 연속 응원과 응원 왕(fans)은 로그인 응원만
create table if not exists guest_cheer(
  sid text not null, person_id bigint not null references people(id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Seoul')::date,
  created_at timestamptz not null default now(),
  primary key(sid, person_id, day));
create index if not exists guest_cheer_p_day on guest_cheer(person_id, day);
create index if not exists guest_cheer_day on guest_cheer(day);
alter table guest_cheer enable row level security;

create or replace function public._cheer_all(d0 date)
returns table(person_id bigint, day date) language sql stable security definer set search_path to 'public' as $$
  select person_id, day from fan_cheer where day>=d0
  union all select person_id, day from guest_cheer where day>=d0 and sid not like 'qa\_%'
$$;
revoke all on function public._cheer_all(date) from public, anon, authenticated;

create or replace function public.cheer_guest(pid bigint, p_sid text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare d date:=(now() at time zone 'Asia/Seoul')::date; n int; st int:=0; k int:=1; r jsonb;
begin
  if auth.uid() is not null then return cheer(pid); end if;
  if p_sid is null or p_sid !~ '^[A-Za-z0-9_-]{6,64}$' then raise exception '잠시 후 다시 응원해 주세요'; end if;
  if not exists(select 1 from people where id=pid and not coalesce(blocked,false)) then raise exception '응원할 수 없는 인물이에요'; end if;
  if exists(select 1 from guest_cheer where sid=p_sid and person_id=pid and day=d) then
    n:=0;
  else
    perform api_quota_hit('gcheer:'||pid, 1, 3);
    perform api_quota_hit('gcheer', 1, 30);
    insert into guest_cheer(sid,person_id,day) values(p_sid,pid,d) on conflict do nothing;
    get diagnostics n=row_count;
  end if;
  loop exit when k>365 or not exists(select 1 from guest_cheer where sid=p_sid and person_id=pid and day=d-k); st:=st+1; k:=k+1; end loop;
  r:=actor_fan(pid);
  return r || jsonb_build_object('mine',true,'streak',st+1,'new',n>0);
end $$;
grant execute on function public.cheer_guest(bigint, text) to anon, authenticated;

-- actor_fan: 서버에 지금 들어 있는 정의에서 응원 숫자 네 줄만 게스트 응원 포함으로 바꿈
do $do$
declare s text := pg_get_functiondef('public.actor_fan(bigint)'::regprocedure); s0 text;
begin
  s0 := s;
  s := replace(s, $a$'today',(select count(*) from fan_cheer where person_id=pid and day=d)$a$,
                  $a$'today',(select count(*) from _cheer_all(d) c where c.person_id=pid and c.day=d)$a$);
  s := replace(s, $a$'week',(select count(*) from fan_cheer where person_id=pid and day>d-7)$a$,
                  $a$'week',(select count(*) from _cheer_all(d-6) c where c.person_id=pid)$a$);
  s := replace(s, $a$'rank',(select r2 from (select person_id, rank() over(order by count(*) desc) r2 from fan_cheer where day>d-7 group by person_id) x where person_id=pid)$a$,
                  $a$'rank',(select r2 from (select c.person_id, rank() over(order by count(*) desc) r2 from _cheer_all(d-6) c group by c.person_id) x where x.person_id=pid)$a$);
  s := replace(s, $a$'ranked',(select count(distinct person_id) from fan_cheer where day>d-7)$a$,
                  $a$'ranked',(select count(distinct c.person_id) from _cheer_all(d-6) c)$a$);
  if s = s0 or position('fan_cheer where person_id=pid and day=d)' in s) > 0 then raise exception 'actor_fan 정의가 예상과 달라요'; end if;
  execute s;
end $do$;
