-- 248 되돌리기: news_feed를 248 이전 정의(사건 사고 거르기 없음)로 돌림
CREATE OR REPLACE FUNCTION public.news_feed(lim integer DEFAULT 30, k text DEFAULT NULL::text, who text[] DEFAULT NULL::text[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.pub desc nulls last), '[]'::jsonb) from (
    select n.id, n.url, n.kind, n.title, n.source, n.pub, n.media, n.thumb, n.summary, n.tids, n.names,
      (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb) from topics t where t.id = any(n.tids)) topics
    from news_item n
    where not n.hidden and n.pub > now() - interval '30 days'
      and (k is null or n.kind = k) and (who is null or n.names && who)
    order by n.pub desc nulls last limit least(greatest(coalesce(lim, 30), 1), 80)) x
$function$;
