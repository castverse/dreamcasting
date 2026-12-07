-- 12/6 David 결정: "알고 계셨나요"에 지금 소식 가운데 확정된 사실만 넣음(수상, 캐스팅 확정, 공개 확정).
-- 진행 중이거나 금방 지나가는 소식(출연 검토, 촬영, 예능)은 배우 페이지 소식 줄에만 남김.
-- 돌려주는 것: [{ kind: award|cast|release, t: 사실 한 줄, d: 날짜, item: 지금 소식 시트용 news_feed 형식 }]
create or replace function public.person_news_facts(nm text)
returns jsonb language sql stable security definer set search_path = public as $$
  with base as (
    select n.id, n.url, n.kind, n.title, n.source, n.pub, n.media, n.thumb, n.summary, n.tids, n.names,
      (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb) from topics t where t.id = any(n.tids)) topics
    from news_item n
    where not n.hidden and n.pub > now() - interval '60 days' and nm = any(n.names)
  ),
  aw as (
    select 'award' kind, case when a.year is null or a.award ~ a.year::text then '' else a.year || '년 ' end || a.award || ' 수상' || coalesce(', 《' || a.work || '》', '') t,
      coalesce(b.pub, a.created_at) d, to_jsonb(b) - 'rk' item
    from award_news a left join base b on b.id = a.news_id
    where a.ok and a.name = nm and a.created_at > now() - interval '60 days'
  ),
  ev as (
    select b.kind, split_part(regexp_replace(b.summary, '\s+', ' ', 'g'), '요. ', 1) || '요.' t, b.pub d, to_jsonb(b) item
    from base b
    where b.summary is not null and (
      (b.kind = 'cast' and (b.title || b.summary) ~ '(캐스팅|출연을? 확정|확정|낙점|합류)' and (b.title || b.summary) !~ '(검토|물망|제안|고심|논의|협의|긍정|타진|유력)')
      or (b.kind = 'release' and (b.title || b.summary) ~ '(첫 방송|첫방|개봉|공개)' and (b.title || b.summary) ~ '(확정|일 |월 |예정)'))
  ),
  allf as (select * from aw union all select * from ev)
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 't', t, 'd', d, 'item', item) order by d desc), '[]'::jsonb)
  from (select distinct on (coalesce((item->>'id'), t)) * from allf order by coalesce((item->>'id'), t), d desc) z
$$;
grant execute on function public.person_news_facts(text) to anon, authenticated;
