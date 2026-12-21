-- 377 되돌리기(되돌리면 기준값이 하루 지난 뒤 first_deck이 다시 405를 냄)
select cron.unschedule('dc-pop-cut-daily');
drop function if exists public._taste_pop_cut_refresh();
create or replace function public._taste_pop_cut()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare r jsonb;
begin
  select v into r from taste_stat where k = 'pop_cut' and at > now() - interval '1 day';
  if r is not null then return r; end if;
  select jsonb_build_object('p50', percentile_cont(0.5) within group (order by pop), 'p80', percentile_cont(0.8) within group (order by pop))
    into r from people where pop is not null and coalesce(acted, true);
  insert into taste_stat(k, v, at) values ('pop_cut', r, now()) on conflict (k) do update set v = excluded.v, at = now();
  return r;
end;
$function$;
