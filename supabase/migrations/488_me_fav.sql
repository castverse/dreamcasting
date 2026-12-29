-- 488: 내 최애에 담은 배우(user_fav)도 '최애가 후보인 배역'과 다가오는 날에 나오게(12/28 PT David, 나 탭 시안 59번)
-- 예전에는 팬 되기(fan_follows)만 읽어, 최애가 있어도 '팬인 배우가 없어요'로 보였음
create or replace function public.fan_days(days integer default 30)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare u uuid := auth.uid(); today date := (now() at time zone 'Asia/Seoul')::date; r jsonb;
begin
  if u is null then return jsonb_build_object('days','[]'::jsonb,'votes',0); end if;
  with f as (select p.id, p.name, p.birth, p.died, min(x.at)::date fd from (
      select ff.person_id pid, ff.created_at at from fan_follows ff where ff.user_id=u
      union all
      select uf.ref::int, uf.at from user_fav uf where uf.user_id=u and uf.kind='a' and uf.ref ~ '^[0-9]{1,9}$') x
    join people p on p.id=x.pid group by p.id, p.name, p.birth, p.died),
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

create or replace function public.me_identity()
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
with u as (select auth.uid() id),
myv as (select v.role_id, v.candidate_id from votes v where v.user_id = (select id from u)
        union all select a.role_id, a.candidate_id from votes_archive a where a.user_id = (select id from u)),
tg as (select d.id, d.grp, d.label, count(*) n from myv join role_tag rt on rt.role_id = myv.role_id and rt.status = 'live'
       join role_tag_def d on d.id = rt.tag_id group by 1, 2, 3),
cats as (select t.cat, count(*) n from myv join roles r on r.id = myv.role_id join topics t on t.id = r.topic_id group by 1),
slots as (select count(*) filter (where r.slot like '%lead') lead, count(*) filter (where r.slot like '%sub' or r.slot = 'support') sub
          from myv join roles r on r.id = myv.role_id),
seasons as (select sw.no from season_week sw where sw.no <= season_no(now()) order by sw.no desc limit 6),
fans as (select p.id pid, p.name from people p where p.id in (
    select ff.person_id from fan_follows ff where ff.user_id = (select id from u)
    union
    select uf.ref::int from user_fav uf where uf.user_id = (select id from u) and uf.kind = 'a' and uf.ref ~ '^[0-9]{1,9}$')),
fr as (select person_id, rank, score from fire_daily where day = (select max(day) from fire_daily)),
races as (select c.person_id pid, r.id rid, t.id tid, t.title, r.ch,
            (select count(*) from votes v where v.candidate_id = c.id) vv,
            (select max(cnt) from (select count(*) cnt from votes v2 where v2.role_id = r.id group by v2.candidate_id) z) topv
          from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
          where c.in_set and c.person_id in (select pid from fans) and t.closed_at is null and t.opens_at <= now() and t.closes_at > now()
            and coalesce(t.auto->>'status', '') <> 'pending')
select case when (select id from u) is null then null else jsonb_build_object(
  'director', jsonb_build_object(
    'votes', (select count(*) from myv),
    'keeps', (select count(*) from role_keep k where k.user_id = (select id from u)),
    'lead', (select lead from slots), 'sub', (select sub from slots),
    'tags', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'g', grp, 'l', label, 'n', n) order by n desc) from (select * from tg order by n desc limit 9) x), '[]'),
    'cats', coalesce((select jsonb_agg(jsonb_build_object('cat', cat, 'n', n) order by n desc) from cats), '[]'),
    'seasons', coalesce((select jsonb_agg(jsonb_build_object('no', no) || season_me(no) order by no desc) from seasons), '[]'),
    'eye', eye_board(1)->'me'),
  'manager', jsonb_build_object(
    'actors', coalesce((select jsonb_agg(jsonb_build_object('pid', f.pid, 'name', f.name, 'rank', fr.rank, 'score', fr.score,
        'races', (select count(*) from races x where x.pid = f.pid),
        'leading', (select count(*) from races x where x.pid = f.pid and x.vv > 0 and x.vv >= x.topv),
        'best', (select jsonb_build_object('tid', x.tid, 'title', x.title, 'ch', x.ch, 'rid', x.rid, 'v', x.vv) from races x where x.pid = f.pid order by x.vv desc, x.rid limit 1))
      order by fr.rank nulls last, f.name) from fans f left join fr on fr.person_id = f.pid), '[]'))) end
$function$;
