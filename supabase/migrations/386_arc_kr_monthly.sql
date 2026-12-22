-- 386 한국 작품 도감 매달 갱신(12/22 David 승인 5단계). 지난해와 올해의 새 드라마, 영화를 더하고 새 배우를 이음
-- 서버 용량이 app_config arc_kr.max_mb(무료 한도 500MB에 맞춰 485)를 넘으면 쉼. 유료 전환 뒤 값을 올릴 것. 멈추려면 arc_kr on을 false로
create or replace function public.arc_kr_kick(p_step text) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare c jsonb; b jsonb; y int := extract(year from now() at time zone 'Asia/Seoul')::int; id bigint;
begin
  select v into c from app_config ac where ac.k = 'arc_kr';
  if (c->'on') is distinct from 'true'::jsonb then return null; end if;
  if pg_database_size(current_database()) > coalesce((c->>'max_mb')::numeric, 485) * 1000000 then return null; end if;
  b := case when p_step in ('tv', 'movie') then jsonb_build_object('sync', p_step, 'from', y - 1, 'to', y, 'dry', false)
            when p_step = 'people' then '{"people":80,"lead":2,"dry":false}'::jsonb end;
  if b is null then raise exception 'bad step'; end if;
  select net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/krlist',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-buddy-key', (select o.v from ops_secret o where o.k = 'buddy_wake')), body := b, timeout_milliseconds := 140000) into id;
  return id;
end $$;
revoke all on function public.arc_kr_kick(text) from public, anon, authenticated;
grant execute on function public.arc_kr_kick(text) to service_role;
update app_config set v = '{"on":true,"max_mb":485}' where k = 'arc_kr';
select cron.schedule('dc-arc-kr-tv', '5 18 5 * *', $$select public.arc_kr_kick('tv')$$);
select cron.schedule('dc-arc-kr-movie', '10 18 5 * *', $$select public.arc_kr_kick('movie')$$);
select cron.schedule('dc-arc-kr-people', '15,20 18 5 * *', $$select public.arc_kr_kick('people')$$);
