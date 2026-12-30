-- 상한만 끄기: update edge_limit set per_ip = 1000000, total = 0;
-- 집계 조회 세 함수를 상한 없이 되돌림(IP 해시는 되돌리지 않음)
create or replace function public.role_peek(rid bigint, cid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with t as (select v.candidate_id, sum(v.weight) s from votes v where v.role_id = rid group by 1)
  select jsonb_build_object('total', coalesce((select sum(s) from t),0), 'mine', coalesce((select s from t where candidate_id = cid),0),
    'top', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'v', t.s) order by t.s desc) from (select * from t order by s desc limit 3) t join candidates c on c.id = t.candidate_id), '[]'))
  where exists(select 1 from candidates where id = cid and role_id = rid)
$function$;
create or replace function public.vs_ratings(tid text) returns table(role_id bigint, cand_id bigint, r real, n integer, w integer, rk integer) language sql stable security definer set search_path to 'public' as $function$
  select v.role_id, v.cand_id, v.r, v.n, v.w, (rank() over (partition by v.role_id order by v.r desc))::int
  from vs_rating v join roles ro on ro.id = v.role_id where ro.topic_id = tid and v.n >= 2 $function$;
create or replace function public.duel_stats(rid bigint, x bigint, y bigint) returns table(a bigint, a_votes integer, b bigint, b_votes integer) language sql stable security definer set search_path to 'public' as $function$
  select least(x,y), (select count(*)::int from duel_votes d where d.role_id = rid and d.a = least(x,y) and d.b = greatest(x,y) and d.winner = least(x,y)),
         greatest(x,y), (select count(*)::int from duel_votes d where d.role_id = rid and d.a = least(x,y) and d.b = greatest(x,y) and d.winner = greatest(x,y)) $function$;
