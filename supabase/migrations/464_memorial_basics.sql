-- 12/23 David(먼저 고쳐줘): 세상을 떠난 배우의 기억하는 날은 별세일로(전에는 생일), 팬 광고판 자리와 상상 CF 대상에서 뺌
-- 김주혁(2017-10-30), 송재림(2024-11-12) 별세일은 보도로 확인해 people.died에 넣음(백업 backup.people_20261223_214916)
CREATE OR REPLACE FUNCTION public.fan_days(days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); today date := (now() at time zone 'Asia/Seoul')::date; r jsonb;
begin
  if u is null then return jsonb_build_object('days','[]'::jsonb,'votes',0); end if;
  with f as (select p.id, p.name, p.birth, p.died, ff.created_at::date fd from fan_follows ff join people p on p.id=ff.person_id where ff.user_id=u),
  b0 as (select id,name,died,(coalesce(died,birth) + make_interval(years => (extract(year from today)-extract(year from coalesce(died,birth)))::int))::date d0 from f where coalesce(died,birth) is not null),
  b as (select id,name,case when died is not null then 'memorial' else 'birthday' end kind,
          case when d0 < today then (d0 + interval '1 year')::date else d0 end d, null::int n
        from b0),
  s as (select id,name,'fan' kind, fd + (k*100) d, k*100 n from f, generate_series(1,20) k where fd + k*100 between today and today + days),
  y as (select id,name,'fanyear' kind, (fd + make_interval(years=>k))::date d, k n from f, generate_series(1,10) k where (fd + make_interval(years=>k))::date between today and today + days),
  allx as (select * from b where d between today and today + days union all select * from s union all select * from y)
  select jsonb_build_object('days', coalesce((select jsonb_agg(jsonb_build_object('pid',id,'name',name,'kind',kind,'date',d,'dd',d-today,'n',n) order by d, kind) from allx),'[]'::jsonb),
    'votes', (select count(*) from votes v where v.user_id=u) + (select count(*) from votes_archive a where a.user_id=u)) into r;
  return r;
end $function$;
CREATE OR REPLACE FUNCTION public._ad_slot_ok(k text, key text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case k
    when 'actor' then key ~ '^[0-9]{1,12}$' and exists(select 1 from people p where p.id = key::bigint and p.merged_into is null and p.died is null)
    when 'topic' then exists(select 1 from topics t where t.id = key)
    when 'result' then key in (select distinct cat from topics where cat is not null)
    else false end $function$;
CREATE OR REPLACE FUNCTION public.cf_tg_ok(tg text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when tg ~ '^w:(movie|tv):[0-9]{1,9}$' then exists(select 1 from work w where w.media = split_part(tg, ':', 2) and w.tmdb_id = split_part(tg, ':', 3)::int)
    when tg ~ '^p:[0-9]{1,12}$' then exists(select 1 from people p where p.id = substr(tg, 3)::bigint and not coalesce(p.blocked, false) and p.died is null and not exists(select 1 from likeness_optout o where o.name = p.name))
    else false end
$function$;
update people set died = date '2017-10-30' where id = 6476 and name = '김주혁' and died is null;
update people set died = date '2024-11-12' where id = 8661 and name = '송재림' and died is null;
