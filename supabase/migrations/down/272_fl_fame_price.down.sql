-- 되돌리기: 예전 fl_prices(화력 순위만). 값은 backup_table('fl_price'), backup_table('fl_pick') 사본에서 되살림
create or replace function public.fl_prices(r integer) returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into fl_price(round, person_id, cost)
  select r, p.id, case when f.rank <= 10 then 30 when f.rank <= 30 then 24 when f.rank <= 80 then 18 when f.rank <= 200 then 12 else 8 end
  from people p
  left join lateral (select rank from fire_daily d where d.person_id = p.id order by day desc limit 1) f on true
  where not coalesce(p.blocked, false) and p.died is null and p.tmdb_id is not null
    and exists (select 1 from candidates c join roles ro on ro.id = c.role_id join topics t on t.id = ro.topic_id
                where c.person_id = p.id and c.kind = 'actor' and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()))
  on conflict do nothing;
end $function$;
drop function if exists fl_reprice_now(); drop function if exists fl_tier_score(); drop function if exists fl_fame_collect(); drop function if exists fl_fame_fetch(int);
drop table if exists fl_fame_req; drop table if exists fl_fame;
select cron.unschedule('dc-fl-fame-fetch'); select cron.unschedule('dc-fl-fame-collect');
