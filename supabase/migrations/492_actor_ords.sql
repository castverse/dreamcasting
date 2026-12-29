-- 배우 페이지 알아보기 포스터를 주연작, 최근작 먼저로 (12/29 David). 데이터 등급 T0(공개된 출연 순서)
-- 배우 한 명의 작품별 출연 순서(0, 1이 주연)만 돌려줌. 읽기 전용
create or replace function public.actor_ords(p_pid bigint)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_object_agg(key, o), '{}') from (
    select c.key, min(c.ord) o from people p join ip_cast c on c.tmdb_person = p.tmdb_id
     where p.id = p_pid and c.ord is not null group by c.key limit 400) x $function$;
revoke all on function public.actor_ords(bigint) from public;
grant execute on function public.actor_ords(bigint) to anon, authenticated, service_role;
