-- 303 (12/13 David 승인): 내가 표를 낸 판이 24시간 안에 마감되면 사이트 안 알림 한 번(회차마다). cron dc-close-soon 매일 09:17 UTC(한국 18:17)
create or replace function public.close_soon_notify()
 returns int language plpgsql security definer set search_path to 'public'
as $f$
declare n int;
begin
  with due as (
    select t.id, t.title, t.opens_at from topics t
    where t.closed_at is null and t.closes_at > now() and t.closes_at <= now() + interval '24 hours'
      and (t.opens_at is null or t.opens_at <= now())
  ), who as (
    select distinct v.user_id, d.id tid, d.title, d.opens_at,
      exists(select 1 from roles r2 where r2.topic_id = d.id and not exists(select 1 from votes v2 where v2.role_id = r2.id and v2.user_id = v.user_id)) left_roles
    from due d join roles r on r.topic_id = d.id join votes v on v.role_id = r.id
    where v.user_id is not null
  ), ins as (
    insert into notices(user_id, kind, topic_id, body, link)
    select w.user_id, 'closing', w.tid,
      '《' || w.title || '》 결과가 내일 나와요.' || case when w.left_roles then ' 남은 배역도 골라 두세요' else '' end,
      '#' || w.tid
    from who w join profiles p on p.id = w.user_id
    where not exists(select 1 from notices n2 where n2.user_id = w.user_id and n2.kind = 'closing' and n2.topic_id = w.tid
                     and n2.created_at >= coalesce(w.opens_at, now() - interval '30 days'))
    returning 1)
  select count(*) into n from ins;
  return n;
end;
$f$;
revoke all on function public.close_soon_notify() from public, anon, authenticated;
select cron.schedule('dc-close-soon', '17 9 * * *', $c$select public.close_soon_notify()$c$);
