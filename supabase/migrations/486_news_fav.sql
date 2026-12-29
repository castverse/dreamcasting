-- 소식 모으기 대상에 최애로 담은 배우를 넣음(12/29 David: 이순재, 김지원 소식이 안 나옴). 예전에는 팬 수(people.fans)만 봐서 user_fav에만 담긴 배우와 고인이 빠졌음
create or replace function public.news_targets() returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  with ot as (select t.id from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and t.closes_at > now()),
  tv as (select r.topic_id, count(v.*) n from roles r join ot on ot.id = r.topic_id left join votes v on v.role_id = r.id group by 1 order by 2 desc limit 40),
  cv as (select c.name, count(v.*) n from candidates c join roles r on r.id = c.role_id join ot on ot.id = r.topic_id left join votes v on v.candidate_id = c.id where c.in_set group by 1 order by 2 desc limit 60),
  fv as (select z.pid, count(distinct z.user_id) n, max(z.at) at from (
      select f.user_id, f.ref::bigint pid, f.at from user_fav f where f.kind = 'a' and f.ref ~ '^\d{1,15}$'
      union all select ff.user_id, ff.person_id, ff.created_at from fan_follows ff) z group by 1)
  select jsonb_build_object('topics', (select coalesce(jsonb_agg(topic_id), '[]') from tv), 'people', (select coalesce(jsonb_agg(name), '[]') from cv),
    'fans', (select coalesce(jsonb_agg(name), '[]') from (select p.name from fv join people p on p.id = fv.pid
      where p.merged_into is null and not coalesce(p.blocked, false) order by fv.n desc, fv.at desc limit 20) f))
$function$;
