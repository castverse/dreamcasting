-- 12/3 내 배우의 날: 생일(월, 일만), 팬이 된 지 100일과 n년. 세상을 떠난 배우는 kind=memorial
-- fan_days(days) : 로그인 유저의 최애 배우 기념일(오늘부터 days일 안) + 내 표 수(단계 막대용)
-- birthdays_today(lim) : 오늘(한국 날짜) 생일인 배우 중 팬이 많은 순(비로그인 포함 모두)
create or replace function public.fan_days(days int default 30)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare u uuid := auth.uid(); today date := (now() at time zone 'Asia/Seoul')::date; r jsonb;
begin
  if u is null then return jsonb_build_object('days','[]'::jsonb,'votes',0); end if;
  with f as (select p.id, p.name, p.birth, p.died, ff.created_at::date fd from fan_follows ff join people p on p.id=ff.person_id where ff.user_id=u),
  b0 as (select id,name,died,(birth + make_interval(years => (extract(year from today)-extract(year from birth))::int))::date d0 from f where birth is not null),
  b as (select id,name,case when died is not null then 'memorial' else 'birthday' end kind,
          case when d0 < today then (d0 + interval '1 year')::date else d0 end d, null::int n
        from b0),
  s as (select id,name,'fan' kind, fd + (k*100) d, k*100 n from f, generate_series(1,20) k where fd + k*100 between today and today + days),
  y as (select id,name,'fanyear' kind, (fd + make_interval(years=>k))::date d, k n from f, generate_series(1,10) k where (fd + make_interval(years=>k))::date between today and today + days),
  allx as (select * from b where d between today and today + days union all select * from s union all select * from y)
  select jsonb_build_object('days', coalesce((select jsonb_agg(jsonb_build_object('pid',id,'name',name,'kind',kind,'date',d,'dd',d-today,'n',n) order by d, kind) from allx),'[]'::jsonb),
    'votes', (select count(*) from votes v where v.user_id=u) + (select count(*) from votes_archive a where a.user_id=u)) into r;
  return r;
end $$;
create or replace function public.birthdays_today(lim int default 6)
returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x),'[]'::jsonb) from (
    select jsonb_build_object('pid',p.id,'name',p.name,'fans',coalesce(p.fans,0)) x from people p
    where p.birth is not null and p.died is null and p.tmdb_id is not null and coalesce(p.blocked,false)=false
      and p.name ~ '^[가-힣A-Za-z .''-]+$'
      and extract(month from p.birth)=extract(month from (now() at time zone 'Asia/Seoul'))
      and extract(day from p.birth)=extract(day from (now() at time zone 'Asia/Seoul'))
      and not exists(select 1 from likeness_optout o where o.name=p.name)
    order by coalesce(p.fans,0) desc, coalesce(p.pop,0) desc limit least(greatest(lim,1),20)) q
$$;
grant execute on function public.fan_days(int), public.birthdays_today(int) to anon, authenticated;
