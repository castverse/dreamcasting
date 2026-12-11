-- 252 되돌리기: news_feed를 248 정의(cat, wk, lc 없음)로 돌리고 252가 만든 함수를 지움
-- 표(ambiguous_title, news_link_report)와 news_item.link_check 열은 데이터 보존을 위해 남김. 지우는 것은 C 사업(결정 요청 이슈)
-- 함께 할 일: newsfeed Edge Function을 252 이전 판(커밋 436be44의 supabase/functions/newsfeed/index.ts, news_link_ctx를 부르지 않는 판)으로 다시 배포하고,
-- 화면도 #35 이전으로(src/live_ia.js의 nwTpBtns는 news_feed의 cat, wk를 씀). 되돌리면 같은 날 들어간 #12 화자 구분 등 12/10 낮 변경도 함께 빠짐. 252 이후 판은 모두 news_link_ctx를 불러 이 함수가 없으면 어떤 판에도 잇지 않음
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
drop function if exists public.news_link_report(bigint, text);
drop function if exists public.news_link_ctx(text[]);
drop function if exists public._title_ambiguous(text);
