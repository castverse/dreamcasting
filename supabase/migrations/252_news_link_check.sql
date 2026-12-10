-- 252 (12/10, 이슈 #35): 지금 소식 기사와 작품 판 연결 검증
-- 원칙: 작품과 무관한 기사는 싣지 않고, 연관 없는 작품과 잇지 않음(펄어비스 게임 '도깨비'가 드라마 《도깨비》 판에 붙던 문제)
-- 1) news_item.link_check: newsfeed가 남기는 연결 판정과 근거(AI 판정, 사람 동시 언급, 매체, 흔한 낱말 엄격 모드)
-- 2) ambiguous_title: 흔한 낱말 작품명. 3글자 이하 제목도 자동으로 엄격 모드
-- 3) news_link_ctx: 판별에 쓰는 판 정보(매체, 연도, 원작 출연진, 만든 사람, 배역명, 후보)
-- 4) news_link_report: 기사 시트 "연결 오류 신고"(로그인 유저, 하루 10건). 바로 연결을 끊고 회귀 테스트 세트에 남김
-- 5) news_feed: 판 버튼을 작품마다 하나로 합치려고 topics에 cat과 wk(작품 키)를 더함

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

create or replace function public.news_link_ctx(p_tids text[])
returns jsonb language sql stable security definer set search_path = public as $$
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
$$;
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

-- news_feed: 판마다 cat(권역판)과 wk(같은 작품 묶음 키)를 더하고, link_check의 works(기사가 실제로 다루는 작품 제목)와 nolink(잇지 말 제목)를 내보냄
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
