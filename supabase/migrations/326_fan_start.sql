-- 326 배우로 시작(12/14 David): 팬이 고른 배우가 후보로 올라 있는 열린 배역을 판마다 하나씩 골라 줌
-- 배우 페이지 "물망 중"과 같은 공개 정보(T0)라 anon도 부를 수 있음. 득표 수는 돌려주지 않음

create or replace function public.fan_roles(p_pid int, p_lim int default 5)
returns table(tid text, rid int, cid int)
language sql stable security definer set search_path = public as $$
  with mine as (
    select v.role_id from votes v where v.user_id = auth.uid()
  ), c as (
    select r.topic_id, r.id rid, c.id cid,
           row_number() over (partition by r.topic_id order by (c.pick is not null) desc, r.pos) rn
    from candidates c
    join roles r on r.id = c.role_id
    where c.person_id = p_pid and c.in_set
      and r.slot is not null and r.stage in ('dream','rumor')
      and role_open(r.id)
      and r.id not in (select role_id from mine)
  )
  select topic_id, rid, cid from c
  where rn = 1
  order by (select count(*) from votes v join roles r2 on r2.id = v.role_id where r2.topic_id = c.topic_id) + (abs(hashtext(topic_id || current_date::text)) % 40) desc
  limit greatest(1, least(coalesce(p_lim, 5), 10));
$$;

create or replace function public.fan_actor_suggest(p_lim int default 12)
returns table(pid int, name text, n int)
language sql stable security definer set search_path = public as $$
  with o as materialized (
    select id from roles where slot is not null and stage in ('dream','rumor') and role_open(id)
  ), x as (
    select c.person_id pid, count(distinct c.role_id) n
    from candidates c join o on o.id = c.role_id
    where c.in_set and c.person_id is not null
    group by 1 having count(distinct c.role_id) >= 3
  ), p as (
    select x.pid, pe.name, x.n::int n, pe.region,
           row_number() over (partition by (pe.region = 'kr') order by coalesce(f.sitelinks,0) + coalesce(pe.fans,0) * 2 desc) pr
    from x join people pe on pe.id = x.pid
    left join fl_fame f on f.person_id = x.pid
    where pe.merged_into is null and coalesce(pe.blocked,false) = false
  ), top as (
    select * from p where pr <= 30
  ), kr as (
    select pid, name, n from top where region = 'kr'
    order by abs(hashtext(name || current_date::text)) limit greatest(1, (coalesce(p_lim,12) * 2) / 3)
  ), other as (
    select pid, name, n from top where coalesce(region,'') <> 'kr'
    order by abs(hashtext(name || current_date::text)) limit greatest(1, coalesce(p_lim,12) / 3)
  )
  select * from kr union all select * from other;
$$;

grant execute on function public.fan_roles(int, int) to anon, authenticated;
grant execute on function public.fan_actor_suggest(int) to anon, authenticated;
