-- 370 첫 세션 최애 고르기의 배우 카드: 지금 열린 배역 2곳 이상에 후보로 오른 배우만(배우를 고르면 그 배우 자리부터 덱이 되도록).
-- 순서는 최근 7일 소식 언급, 팬 수, 후보 자리 수(5곳까지만 셈), 날마다 조금씩 섞음
create or replace function public.first_actors(p_lim int default 6)
returns jsonb language sql stable security definer set search_path = public as $$
  with o as (select r.id from roles r where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id)),
  c as (
    select c.person_id pid, count(distinct c.role_id) n from candidates c join o on o.id = c.role_id
    where c.in_set and c.person_id is not null group by 1 having count(distinct c.role_id) >= 2),
  nw as (select unnest(n.names) nm, count(*) k from news_item n where n.pub > now() - interval '7 days' and not coalesce(n.hidden,false) group by 1)
  select coalesce(jsonb_agg(jsonb_build_object('pid', z.pid, 'name', z.name, 'chip', z.chip, 'cc', z.cc) order by z.sc desc), '[]'::jsonb) from (
    select c.pid, p.name, c.n,
      case when coalesce(nw.k,0) >= 3 then '이번 주 소식 ' || nw.k else '열린 배역 ' || least(c.n, 99) || '곳 후보' end chip,
      case when coalesce(nw.k,0) >= 3 then 'news' else 'buzz' end cc,
      least(coalesce(nw.k,0), 20) * 3 + least(c.n, 5) * 4 + least(coalesce(p.fans,0), 30) + (abs(hashtext(p.name || current_date::text)) % 25) sc
    from c join people p on p.id = c.pid and p.merged_into is null
    left join nw on nw.nm = p.name
    order by sc desc limit greatest(2, least(coalesce(p_lim,6), 20))) z
$$;
grant execute on function public.first_actors(int) to anon, authenticated;
