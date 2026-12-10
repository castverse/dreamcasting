-- 248 (12/9, 이슈 #8 David 결정 선택지 1): 지금 소식의 사건 사고(kind incident)는 우리와 이어진 것만 보여 줌
-- 이어진 것: 기사에 열린 판(tids)이 걸렸거나, 기사 속 배우(names)가 열린 판의 보이는 후보이거나, 팬이 많은 배우(news_targets와 같은 상위 20명)
-- 나머지 종류는 그대로. 서버의 현재 정의(pg_get_functiondef)를 기준으로 incident 조건만 더함
CREATE OR REPLACE FUNCTION public.news_feed(lim integer DEFAULT 30, k text DEFAULT NULL::text, who text[] DEFAULT NULL::text[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with ot as (select t.id from topics t where t.closed_at is null and (t.closes_at is null or t.closes_at > now())),
  linked as (
    select array_agg(distinct c.name) nm from candidates c join roles r on r.id = c.role_id join ot on ot.id = r.topic_id where c.in_set
  ),
  fanned as (
    select array_agg(name) nm from (select name from people where coalesce(fans, 0) > 0 and died is null order by fans desc limit 20) f
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.pub desc nulls last), '[]'::jsonb) from (
    select n.id, n.url, n.kind, n.title, n.source, n.pub, n.media, n.thumb, n.summary, n.tids, n.names,
      (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb) from topics t where t.id = any(n.tids)) topics
    from news_item n
    where not n.hidden and n.pub > now() - interval '30 days'
      and (k is null or n.kind = k) and (who is null or n.names && who)
      and (n.kind is distinct from 'incident'
        or exists (select 1 from ot where ot.id = any(n.tids))
        or n.names && coalesce((select nm from linked), '{}')
        or n.names && coalesce((select nm from fanned), '{}'))
    order by n.pub desc nulls last limit least(greatest(coalesce(lim, 30), 1), 80)) x
$function$;
