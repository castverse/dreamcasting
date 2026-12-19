-- 364: 지금 소식은 발행 14일 안 기사만(12/18 David). 배우 페이지 소식 줄(who 지정)은 기사가 드물어 30일 유지
create or replace function public.news_feed(lim integer default 30, k text default null::text, who text[] default null::text[])
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with ot as (select t.id from topics t where t.closed_at is null and (t.closes_at is null or t.closes_at > now())),
  linked as (
    select array_agg(distinct c.name) nm from candidates c join roles r on r.id = c.role_id join ot on ot.id = r.topic_id where c.in_set
  ),
  fanned as (
    select array_agg(name) nm from (select name from people where coalesce(fans, 0) > 0 and died is null order by fans desc limit 20) f
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.pub desc nulls last), '[]'::jsonb) from (
    select n.id, n.url, n.kind, n.title, n.source, n.pub, n.media, n.thumb, n.summary, n.tids, n.names,
      (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'cat', t.cat,
          'wk', coalesce(t.work->>'tmdb', t.work->>'title', t.title), 'y', t.work->>'year',
          'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb) from topics t where t.id = any(n.tids)) topics,
      case when n.link_check is null then null else jsonb_build_object('works', n.link_check->'works', 'medium', n.link_check->'medium') end lc
    from news_item n
    where not n.hidden and n.pub > now() - case when who is null then interval '14 days' else interval '30 days' end
      and (k is null or n.kind = k) and (who is null or n.names && who)
      and (n.kind is distinct from 'incident'
        or exists (select 1 from ot where ot.id = any(n.tids))
        or n.names && coalesce((select nm from linked), '{}')
        or n.names && coalesce((select nm from fanned), '{}'))
    order by n.pub desc nulls last limit least(greatest(coalesce(lim, 30), 1), 80)) x
$function$;
