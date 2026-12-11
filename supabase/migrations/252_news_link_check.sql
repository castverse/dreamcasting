-- 252 (12/10, 이슈 #35): 지금 소식 기사와 판 연결 검증
-- 기록용: 이 파일 내용은 12/10 23:11 UTC에 다른 작업 세션이 서버에 이미 적용함(schema_migrations 20261210231155 252_news_link_check).
-- 저장소에 파일이 없어 PR(이슈 #35 1~5, 8번) 작업에서 서버 기록과 현재 정의(pg_get_functiondef)를 그대로 옮겨 적음.
-- news_link_ctx는 적용 뒤 서버에서 한 번 더 고친 현재 정의(work.cast 이름 포함)로 적음
-- 이 PR이 새로 바꾸는 DB 구조는 없음. 다시 실행해도 같은 결과(if not exists, on conflict do nothing, create or replace)
-- news_item.link_check(jsonb): newsfeed가 판정 결과를 저장
--   {v, at, keep, medium, reason, works, about_work{판id: yes|no|unsure}, why{판id: 판정 요약}, drop?, reported?, reported_tids?}
-- ambiguous_title: 흔한 낱말 작품명(엄격 모드) 목록. newsfeed가 코드 목록(link.ts AMBIGUOUS), app_config news_ambiguous와 합쳐 읽음
-- news_link_report: 기사 카드 "오류 신고"로 연결을 끊은 기록(화면 연결은 후속, 이슈 #35 7번)

alter table public.news_item add column if not exists link_check jsonb;

create table if not exists public.ambiguous_title (
  t text primary key,
  why text,
  created_at timestamptz not null default now()
);
alter table public.ambiguous_title enable row level security;
insert into public.ambiguous_title (t, why) values
  ('도깨비', '게임, 예능 별명(낭만 도깨비, 트롯 도깨비)'),
  ('슈퍼맨', '별명(새신랑 슈퍼맨)'),
  ('원피스', '의상'),
  ('터미네이터', '비유(AI, 무기 칼럼)'),
  ('태양', '일반 명사'),
  ('오즈', '일반 명사'),
  ('미생', '일반 명사'),
  ('기생충', '일반 명사'),
  ('괴물', '일반 명사'),
  ('시그널', '일반 명사'),
  ('비밀의 숲', '일반 명사'),
  ('밀정', '일반 명사'),
  ('터널', '일반 명사'),
  ('아바타', '일반 명사')
on conflict (t) do nothing;

create or replace function public._title_ambiguous(p text)
returns boolean language sql stable set search_path = public as $$
  select char_length(regexp_replace(coalesce(p, ''), '[^가-힣A-Za-z0-9]', '', 'g')) <= 3
    or exists (select 1 from ambiguous_title a where a.t = p)
$$;

CREATE OR REPLACE FUNCTION public.news_link_ctx(p_tids text[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_object_agg(t.id, jsonb_build_object(
    'title', t.title,
    'cat', t.cat,
    'kind', coalesce(t.work->>'kind', ''),
    'year', coalesce(t.work->>'year', ''),
    'amb', _title_ambiguous(t.title),
    'people', (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from (
        select r.orig x from roles r where r.topic_id = t.id and coalesce(r.orig, '') <> ''
        union select jsonb_array_elements_text(coalesce(t.work->'makers', '[]'::jsonb))
        union select c->>'name' from jsonb_array_elements(case when jsonb_typeof(t.work->'cast') = 'array' then t.work->'cast' else '[]'::jsonb end) c
        union (select c.name from candidates c join roles r on r.id = c.role_id where r.topic_id = t.id and c.in_set limit 30)
      ) p where char_length(x) >= 2),
    'chars', (select coalesce(jsonb_agg(distinct split_part(r.ch, ' (', 1)), '[]'::jsonb) from roles r where r.topic_id = t.id and char_length(split_part(r.ch, ' (', 1)) >= 2)
  )), '{}'::jsonb)
  from topics t where t.id = any(p_tids)
$function$;
revoke all on function public.news_link_ctx(text[]) from public, anon, authenticated;

create table if not exists public.news_link_report (
  id bigserial primary key,
  news_id bigint not null references public.news_item(id),
  uid uuid,
  tids text[],
  note text,
  created_at timestamptz not null default now()
);
alter table public.news_link_report enable row level security;

create or replace function public.news_link_report(p_id bigint, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); old text[];
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if (select count(*) from news_link_report where uid = u and created_at > now() - interval '1 day') >= 10 then
    raise exception '오늘은 신고를 더 받을 수 없어요';
  end if;
  select tids into old from news_item where id = p_id;
  if not found then raise exception '소식을 찾지 못했어요'; end if;
  insert into news_link_report (news_id, uid, tids, note) values (p_id, u, old, left(p_note, 200));
  update news_item set tids = '{}',
    link_check = coalesce(link_check, '{}'::jsonb) || jsonb_build_object('reported', now(), 'reported_tids', to_jsonb(old))
  where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.news_link_report(bigint, text) from public, anon;
grant execute on function public.news_link_report(bigint, text) to authenticated;

-- news_feed: 판마다 cat(권역판 라벨), wk(같은 작품 묶기), 기사마다 lc(AI가 본 작품 제목 works, 매체 medium)를 더함
create or replace function public.news_feed(lim integer default 30, k text default null::text, who text[] default null::text[])
returns jsonb language sql stable security definer set search_path to 'public' as $function$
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
          'wk', coalesce(t.work->>'tmdb', t.work->>'title', t.title),
          'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb) from topics t where t.id = any(n.tids)) topics,
      case when n.link_check is null then null else jsonb_build_object('works', n.link_check->'works', 'medium', n.link_check->'medium') end lc
    from news_item n
    where not n.hidden and n.pub > now() - interval '30 days'
      and (k is null or n.kind = k) and (who is null or n.names && who)
      and (n.kind is distinct from 'incident'
        or exists (select 1 from ot where ot.id = any(n.tids))
        or n.names && coalesce((select nm from linked), '{}')
        or n.names && coalesce((select nm from fanned), '{}'))
    order by n.pub desc nulls last limit least(greatest(coalesce(lim, 30), 1), 80)) x
$function$;
