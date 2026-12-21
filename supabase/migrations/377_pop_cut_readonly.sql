-- 12/21 David 신고: 최애 배우를 골랐는데 화제 판이 뜸.
-- 원인: first_deck(stable)이 부르는 _taste_pop_cut이 하루 지난 기준값을 읽기 전용 트랜잭션에서 저장하려다 25006(405)
-- 고침: 읽기는 저장된 값만, 다시 계산은 하루 한 번 cron. 12/21 운영 DB 반영
create or replace function public._taste_pop_cut()
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select coalesce(
    (select v from taste_stat where k = 'pop_cut'),
    (select jsonb_build_object('p50', percentile_cont(0.5) within group (order by pop), 'p80', percentile_cont(0.8) within group (order by pop))
       from people where pop is not null and coalesce(acted, true)))
$function$;

create or replace function public._taste_pop_cut_refresh()
 returns void
 language sql
 security definer
 set search_path to 'public'
as $function$
  insert into taste_stat(k, v, at)
  select 'pop_cut', jsonb_build_object('p50', percentile_cont(0.5) within group (order by pop), 'p80', percentile_cont(0.8) within group (order by pop)), now()
    from people where pop is not null and coalesce(acted, true)
  having count(*) > 0
  on conflict (k) do update set v = excluded.v, at = excluded.at
$function$;
revoke all on function public._taste_pop_cut_refresh() from public, anon, authenticated;

select cron.schedule('dc-pop-cut-daily', '41 19 * * *', 'select public._taste_pop_cut_refresh()');
