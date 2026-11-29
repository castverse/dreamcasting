-- 배우 도감: 나와 취향이 비슷한 사람들이 고른 배우(내가 아직 안 고른 배우), 지금 후보로 오른 인기 배우
create or replace function public.actor_suggest(lim int default 12) returns jsonb
language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() u),
  mine as (select v.candidate_id, c.person_id from votes v join candidates c on c.id = v.candidate_id, me where v.user_id = me.u),
  peers as (select v.user_id, count(*) n from votes v join mine m on m.candidate_id = v.candidate_id, me where v.user_id <> me.u group by 1),
  pick as (select c.person_id pid, sum(p.n) w, count(distinct p.user_id) k from votes v join peers p on p.user_id = v.user_id join candidates c on c.id = v.candidate_id
           where c.person_id is not null and c.person_id not in (select person_id from mine where person_id is not null)
             and c.person_id not in (select person_id from fan_follows, me where user_id = me.u) group by 1)
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'fans', coalesce(p.fans,0), 'why', format('취향이 비슷한 %s명이 골랐어요', k.k)) order by k.w desc, k.k desc), '[]')
  from (select * from pick order by w desc, k desc limit least(lim, 30)) k join people p on p.id = k.pid $$;
grant execute on function public.actor_suggest(int) to authenticated;

create or replace function public.actor_popular(lim int default 18) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'fans', fans, 'roles', n) order by pop desc nulls last), '[]') from (
    select p.id, p.name, coalesce(p.fans,0) fans, p.pop, count(distinct c.role_id) n
    from people p join candidates c on c.person_id = p.id join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
    where t.closed_at is null and coalesce(t.opens_at, now()) <= now() group by p.id order by p.pop desc nulls last limit least(lim, 40)) z $$;
grant execute on function public.actor_popular(int) to anon, authenticated;

-- 배역 도감의 후보 수는 모든 후보로 셈(role_catalog 패치)
do $$ declare d text := pg_get_functiondef('public.role_catalog(text)'::regprocedure); n text;
begin n := replace(d, 'where c.role_id = ro.id and coalesce(c.in_set, true)) cands', 'where c.role_id = ro.id) cands'); if n = d then raise exception 'role_catalog 패치 위치를 못 찾음'; end if; execute n; end $$;
