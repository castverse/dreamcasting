-- 400(서버에는 398 이름으로 반영): 399 리뷰 반영. 네 명 묶음을 만들기 전에 배역마다 9명으로 줄임(열린 배역이 늘어도 빠르게), 탐색 자리도 같은 결 세 번까지 셈,
--      유형 채우기는 순서를 돌려 실패하는 배우가 줄을 막지 않게, AI가 거의 못 매긴 배우(claude, 3편 미만)는 3일 뒤 다시
do $do$
declare d text := pg_get_functiondef('public._first_deck_bal'::regproc); n text;
begin
  n := replace(d, 'from c1 x join c1 y on', 'from (select * from c1 where n <= 9) x join (select * from c1 where n <= 9) y on');
  n := replace(n, 'join c1 z on', 'join (select * from c1 where n <= 9) z on');
  n := replace(n, 'join c1 w on', 'join (select * from c1 where n <= 9) w on');
  n := replace(n, 'case when v_x then case when cat = any(v_cats) then 1 else 0 end else', 'case when v_x then case when why = ''r'' and v_r >= 3 and k <= 6 then 9 when cat = any(v_cats) then 1 else 0 end else');
  if n = d or n not like '%n <= 9) w on%' or n not like '%then 9 when cat%' then raise exception '_first_deck_bal 본문이 예상과 다름'; end if;
  execute n;
end $do$;

create or replace function public._rtype_open_todo(n int) returns table(id bigint, name text, tmdb_id int) language sql stable security definer set search_path to 'public' as $function$
  select p.id, p.name, p.tmdb_id::int from people p
  where p.tmdb_id is not null
    and p.id in (select c.person_id from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
      where c.in_set and r.slot is not null and r.stage in ('dream','rumor') and t.closed_at is null and t.opens_at <= now() and now() < t.closes_at)
    and (select count(*) from film_type f where f.person_id = p.id and f.code is not null) < 3
    and not exists (select 1 from film_type_run r where r.person_id = p.id and r.at > now() - case when r.note = 'claude' then interval '3 days' else interval '30 days' end)
  order by md5(p.id::text || date_trunc('hour', now())::text) limit greatest(1, least(n, 20))
$function$;
