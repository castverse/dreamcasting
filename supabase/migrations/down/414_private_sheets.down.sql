-- 414 되돌리기
create or replace view public.v_sheets with (security_invoker = false, security_barrier = true) as
 select s.id, s.topic_id, s.picks, s.likes, s.updated_at, p.nickname,
    case when s.user_id = (select auth.uid()) then s.user_id end as user_id,
    s.reason,
    case when s.poster_hidden then null::text else s.poster_url end as poster_url,
    s.poster_kind
   from sheets s join profiles p on p.id = s.user_id
  where s.user_id = (select auth.uid()) or can_see(s.topic_id);

create or replace function public.topic_combos(tid text)
 returns table(ckey text, picks jsonb, users integer, nicks text[], comments integer, mine boolean)
 language sql stable security definer set search_path to 'public'
as $function$
  with rs as (select id from roles where topic_id = tid and slot is not null and stage in ('dream','rumor')),
  sh as (
    select s.user_id, (select jsonb_object_agg(r.id::text, coalesce((select name from candidates c where c.id = (s.picks->r.id::text->>'c')::bigint), s.picks->r.id::text->>'n') || coalesce(' (' || (s.picks->r.id::text->>'y') || ')', '')) from rs r) as p
    from sheets s where s.topic_id = tid and not exists(select 1 from rs r where not (s.picks ? r.id::text))
  ), g as (select md5(p::text) k, p, count(*)::int n, array_agg(pr.nickname order by pr.nickname) filter (where pr.nickname is not null) nk, bool_or(sh.user_id = auth.uid()) me
    from sh join profiles pr on pr.id = sh.user_id where p is not null group by p)
  select g.k, g.p, g.n, g.nk[1:5], (select count(*)::int from thread_comments t where t.topic_id = tid and t.ckey = g.k and not t.deleted), coalesce(g.me,false)
  from g where can_see(tid) order by g.n desc, g.k $function$;
