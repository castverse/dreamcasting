create or replace function public.news_targets() returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  with ot as (select t.id from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and t.closes_at > now()),
  tv as (select r.topic_id, count(v.*) n from roles r join ot on ot.id = r.topic_id left join votes v on v.role_id = r.id group by 1 order by 2 desc limit 40),
  cv as (select c.name, count(v.*) n from candidates c join roles r on r.id = c.role_id join ot on ot.id = r.topic_id left join votes v on v.candidate_id = c.id where c.in_set group by 1 order by 2 desc limit 60)
  select jsonb_build_object('topics', (select coalesce(jsonb_agg(topic_id), '[]') from tv), 'people', (select coalesce(jsonb_agg(name), '[]') from cv),
    'fans', (select coalesce(jsonb_agg(name), '[]') from (select name from people where coalesce(fans, 0) > 0 and died is null order by fans desc limit 20) f))
$function$;
