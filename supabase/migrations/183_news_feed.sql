-- 12/6 David 요청: 이야기 탭 "지금 소식". 열린 판 작품, 후보 배우, 팬이 있는 배우 이름으로 바깥 뉴스와 영상을 모아 요약해 사이트 안에서 보여 줌
-- 모으는 일은 Edge Function newsfeed(하루 3번 예약). 기사 원문은 저장하지 않고 제목, 출처, 우리가 쓴 2~3줄 요약, 관련 판과 배우만
-- kind: cast 캐스팅, decline 고사, replace 교체 하차, press 제작발표회, shoot 촬영, release 공개, award 수상, variety 예능 발언, incident 사건 사고, etc
create table if not exists public.news_item (
  id bigserial primary key,
  url text not null unique,
  kind text not null default 'etc',
  title text not null,
  source text,
  pub timestamptz,
  media text not null default 'news',
  thumb text,
  summary text,
  tids text[] not null default '{}',
  names text[] not null default '{}',
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists news_item_pub on public.news_item (pub desc);
alter table public.news_item enable row level security;
drop policy if exists news_item_read on public.news_item;
create policy news_item_read on public.news_item for select using (not hidden);

create or replace function public.news_feed(lim integer default 30, k text default null, who text[] default null)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.pub desc nulls last), '[]'::jsonb) from (
    select n.id, n.url, n.kind, n.title, n.source, n.pub, n.media, n.thumb, n.summary, n.tids, n.names,
      (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb) from topics t where t.id = any(n.tids)) topics
    from news_item n
    where not n.hidden and n.pub > now() - interval '30 days'
      and (k is null or n.kind = k) and (who is null or n.names && who)
    order by n.pub desc nulls last limit least(greatest(coalesce(lim, 30), 1), 80)) x
$function$;
grant execute on function public.news_feed(integer, text, text[]) to anon, authenticated;

create or replace function public.news_hide(nid bigint, on_ boolean default true)
 returns void language plpgsql security definer set search_path to 'public'
as $function$ begin perform op_check(); update news_item set hidden = on_ where id = nid; end $function$;

-- newsfeed가 찾을 대상: 표가 많은 열린 판 40개, 그 판들의 후보 중 표가 많은 배우 60명, 팬이 많은 배우 20명(서비스 키로만 부름)
create or replace function public.news_targets() returns jsonb
 language sql stable security definer set search_path to 'public'
as $function$
  with ot as (select t.id from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and t.closes_at > now()),
  tv as (select r.topic_id, count(v.*) n from roles r join ot on ot.id = r.topic_id left join votes v on v.role_id = r.id group by 1 order by 2 desc limit 40),
  cv as (select c.name, count(v.*) n from candidates c join roles r on r.id = c.role_id join ot on ot.id = r.topic_id left join votes v on v.candidate_id = c.id where c.in_set group by 1 order by 2 desc limit 60)
  select jsonb_build_object('topics', (select coalesce(jsonb_agg(topic_id), '[]') from tv), 'people', (select coalesce(jsonb_agg(name), '[]') from cv),
    'fans', (select coalesce(jsonb_agg(name), '[]') from (select name from people where coalesce(fans, 0) > 0 and died is null order by fans desc limit 20) f))
$function$;
revoke execute on function public.news_targets() from public, anon, authenticated;
