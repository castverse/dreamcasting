-- 12/16 밤 David: 평점 두 축. 작품 평점(작품 자체, 어디서든)과 연기 평점(배우 페이지에서 연 작품, 배우 x 배역, 기존 perf_scores).
-- 입력은 별 다섯 개 반 개 단위 = 10, 20, ... 100으로 저장(기존 연기 점수 0~100과 같은 척도). 화면은 별 단위 평균과
-- "김선호 출연작 평균 대비 +0.3"(배우 맥락) 또는 "전체 작품 평균 대비"(배우 맥락 없음). 5명 미만 평가는 평균을 숨기고 개수만
create table if not exists public.work_scores(
  user_id uuid not null references auth.users(id) on delete cascade,
  media text not null check (media in ('movie','tv')),
  tmdb_id int not null,
  title text, year int,
  score int not null check (score between 10 and 100 and score % 10 = 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, media, tmdb_id));
create index if not exists work_scores_work on public.work_scores(media, tmdb_id);
alter table public.work_scores enable row level security;

create or replace function public.rate_work(med text, tid int, ttl text, yr int, sc int)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := me(); first boolean; n int; a numeric;
begin
  if med not in ('movie','tv') then raise exception '작품 종류를 알 수 없어요'; end if;
  if sc is null or sc < 10 or sc > 100 or sc % 10 <> 0 then raise exception '별 반 개부터 다섯 개까지 골라 주세요'; end if;
  if yr is not null and yr > extract(year from now())::int then raise exception '아직 공개되지 않은 작품은 평가할 수 없어요'; end if;
  first := not exists(select 1 from work_scores where user_id = u and media = med and tmdb_id = tid);
  insert into work_scores(user_id, media, tmdb_id, title, year, score) values (u, med, tid, left(btrim(coalesce(ttl,'')), 80), yr, sc)
    on conflict (user_id, media, tmdb_id) do update set score = excluded.score, updated_at = now();
  if first then perform award(u, 5, '작품 평가', 'work:' || med || ':' || tid); end if;
  insert into events(kind, user_id, value, meta) values ('work_score', u, sc, jsonb_build_object('tmdb', tid, 'media', med, 'year', yr));
  select count(*), round(avg(score),1) into n, a from work_scores where media = med and tmdb_id = tid;
  return jsonb_build_object('n', n, 'avg', a);
end $function$;

-- 작품 묶음의 평점(평가 수, 평균, 내 점수)과 전체 작품 평균(평가 5명 이상인 작품들의 평균의 평균, 그런 작품 수)
create or replace function public.work_board(keys jsonb)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with k as (select split_part(x,':',1) media, nullif(split_part(x,':',2),'')::int tmdb_id from jsonb_array_elements_text(coalesce(keys,'[]'::jsonb)) x limit 200),
  per as (select media, tmdb_id, count(*) n, avg(score) a from work_scores group by 1,2),
  allw as (select avg(a) a, count(*) c from per where n >= 5)
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object('k', k.media||':'||k.tmdb_id, 'n', coalesce(p.n,0), 'avg', round(p.a,1),
       'my', (select s.score from work_scores s where s.user_id = auth.uid() and s.media = k.media and s.tmdb_id = k.tmdb_id)))
       from k left join per p on p.media = k.media and p.tmdb_id = k.tmdb_id where k.tmdb_id is not null), '[]'::jsonb),
    'all_avg', (select round(a,1) from allw), 'all_n', (select c from allw)) $function$;

grant execute on function public.rate_work(text,int,text,int,int) to authenticated;
grant execute on function public.work_board(jsonb) to anon, authenticated;
revoke execute on function public.rate_work(text,int,text,int,int) from anon, public;

-- 데이터 상품: 배역 연기 평점과 작품 평점의 차이(테스트와 QA 제외)
create or replace view mart.acting_work_gap as
  with pa as (select pf.person_id, pf.media, pf.tmdb_id, pf.title, pf.ch, count(*) n, avg(s.score) a
              from public.perf_scores s join public.performances pf on pf.id = s.perf_id
              left join public.profiles pr on pr.id = s.user_id where pr.test_tag is null group by 1,2,3,4,5),
       wa as (select w.media, w.tmdb_id, count(*) n, avg(w.score) a from public.work_scores w
              left join public.profiles pr on pr.id = w.user_id where pr.test_tag is null group by 1,2)
  select pa.person_id, pe.name person, pa.media, pa.tmdb_id, pa.title, pa.ch, pa.n acting_n, round(pa.a,1) acting_avg,
         coalesce(wa.n,0) work_n, round(wa.a,1) work_avg, round(pa.a - wa.a,1) gap
  from pa join public.people pe on pe.id = pa.person_id left join wa on wa.media = pa.media and wa.tmdb_id = pa.tmdb_id;
insert into mart.catalog(name, title, grain, measures, k_col, note)
select 'acting_work_gap', '배역 연기 평점과 작품 평점 차이', '배우 x 작품(배역)', 'acting_n, acting_avg, work_n, work_avg, gap', 'acting_n',
       '배우 페이지에서 연 작품 화면의 연기 평점(perf_scores)과 작품 평점(work_scores 345). 0~100(별 반 개 = 10). gap이 크면 배역은 사랑받았지만 작품은 아쉬운 경우'
where not exists (select 1 from mart.catalog where name = 'acting_work_gap');
