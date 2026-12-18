-- 356 되돌리기: actor_fan의 응원 숫자를 fan_cheer만으로, 게스트 응원 함수 제거(guest_cheer 표는 남김)
do $do$
declare s text := pg_get_functiondef('public.actor_fan(bigint)'::regprocedure);
begin
  s := replace(s, $a$'today',(select count(*) from _cheer_all(d) c where c.person_id=pid and c.day=d)$a$, $a$'today',(select count(*) from fan_cheer where person_id=pid and day=d)$a$);
  s := replace(s, $a$'week',(select count(*) from _cheer_all(d-6) c where c.person_id=pid)$a$, $a$'week',(select count(*) from fan_cheer where person_id=pid and day>d-7)$a$);
  s := replace(s, $a$'rank',(select r2 from (select c.person_id, rank() over(order by count(*) desc) r2 from _cheer_all(d-6) c group by c.person_id) x where x.person_id=pid)$a$, $a$'rank',(select r2 from (select person_id, rank() over(order by count(*) desc) r2 from fan_cheer where day>d-7 group by person_id) x where person_id=pid)$a$);
  s := replace(s, $a$'ranked',(select count(distinct c.person_id) from _cheer_all(d-6) c)$a$, $a$'ranked',(select count(distinct person_id) from fan_cheer where day>d-7)$a$);
  execute s;
end $do$;
drop function if exists public.cheer_guest(bigint, text);
drop function if exists public._cheer_all(date);
