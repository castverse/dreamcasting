-- 396 되돌리기: 오늘의 도감을 하루 한 장으로
select cron.unschedule('dc-arc-today');
drop function if exists public.arc_today_list(), public.arc_today_refresh(), public._arc_today_calc(date);
drop view if exists public._arc_today_works;
delete from arc_cache where k like 'today:%';
create or replace function public.arc_today() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; m int := (d - date '2026-01-01') % 3; r _arc_role_v; j jsonb; c jsonb;
begin
  if m = 1 then
    select jsonb_build_object('kind','actor','id',p.id,'n',p.name,'p',_arc_face(p.id),'bd', to_char(p.birth,'MM-DD') = to_char(d,'MM-DD'),
      'w', (select jsonb_agg(t) from (select w.title t from ip_cast c join ip_work w on w.key=c.key where c.tmdb_person=p.tmdb_id and c.ord<=5 and not _arc_skip(w.genres) order by w.pop desc nulls last limit 3) q)) into j
    from people p where p.merged_into is null and not coalesce(p.blocked,false) and p.region='kr' and p.died is null and p.pop > 2
      and not exists (select 1 from person_screen s where s.person_id=p.id and s.status='hidden')
      and (select count(*) from ip_cast c join ip_work w on w.key = c.key where c.tmdb_person=p.tmdb_id and c.profile is not null and c.ord<=5 and not _arc_skip(w.genres)) >= 2
    order by coalesce(to_char(p.birth,'MM-DD') = to_char(d,'MM-DD'), false) desc, md5(p.id::text || d::text) limit 1;
  elsif m = 2 then
    select jsonb_build_object('kind','work','k',key,'t',title,'y',year,'p',poster,'g',to_jsonb(genres[1:2])) into j from ip_work
    where lang='ko' and poster is not null and not _arc_skip(genres) and pop is not null and year < extract(year from d) order by md5(key || d::text) limit 1;
  end if;
  if j is null then
    select v.* into r from _arc_role_v v join role_card rc on rc.role_id = v.id and rc.card->>'summary' is not null
      where v.orig_pid is not null and _arc_face(v.orig_pid) is not null order by exists(select 1 from ip_work w where w.key = v.wkey and w.lang='ko') desc, md5(v.id::text || d::text) limit 1;
    select card into c from role_card where role_id = r.id;
    j := _arc_role_j(r) || jsonb_build_object('kind','role','sum',c->>'summary','tags',c->'tags');
  end if;
  return j;
end $$;
-- arc_pick 표는 고른 목록이라 남겨 둠
