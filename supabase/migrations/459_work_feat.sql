-- 배우 지도 계산에 쓸 작품 성과(12/23 David "흥행 성과나 수상 실적도 반영해줄 수 있나?"). 모으기만 함, 지도 계산은 460
-- 공개 데이터만: TMDB 평점, 평가 수, 극장 매출 / 영화진흥위원회 누적 관객 / 넷플릭스 공식 톱10(nf_top10) / Wikidata 수상. 화면과 공개 키로는 읽을 수 없음
create table if not exists public.work_feat(work_id bigint primary key references public.work(id) on delete cascade, en text, votes int, rating real, revenue bigint, tm_at timestamptz, aw_at timestamptz);
create table if not exists public.work_award(work_id bigint not null references public.work(id) on delete cascade, qid text not null, year int not null default 0, person_id bigint not null default 0, label text, primary key(work_id, qid, year, person_id));
create table if not exists public.feat_person(person_id bigint primary key, aw_at timestamptz);
create table if not exists public.kobis_peak(movie_cd text primary key, nm text not null, open_dt date, audi bigint not null default 0);
create table if not exists public.feat_box_day(day date primary key);
alter table public.work_feat enable row level security; alter table public.work_award enable row level security; alter table public.feat_person enable row level security; alter table public.kobis_peak enable row level security; alter table public.feat_box_day enable row level security;
revoke all on public.work_feat, public.work_award, public.feat_person, public.kobis_peak, public.feat_box_day from anon, authenticated;

-- 지도 배우가 두 명 이상 나온 작품과 지도 배우를 할 일로 올림
create or replace function public.feat_seed() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a int; b int;
begin
  insert into work_feat(work_id) select c.work_id from credit c join work w on w.id = c.work_id where c.person_id in (select person_id from amap_node) and w.tmdb_id is not null and w.media in ('movie', 'tv')
    group by 1 having count(distinct c.person_id) >= 2 on conflict do nothing;
  get diagnostics a = row_count;
  insert into feat_person(person_id) select person_id from amap_node on conflict do nothing;
  get diagnostics b = row_count;
  return jsonb_build_object('works', a, 'people', b);
end $$;
-- 다시 볼 때: 최근 두 해 작품은 25일, 나머지는 1년(수상은 25일, 반년)
create or replace function public.feat_todo(p_do text, p_n int) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'm', m, 't', t)), '[]') from (
    select * from (
      select w.id, w.media m, w.tmdb_id::bigint t, case when p_do = 'tmdb' then f.tm_at else f.aw_at end at, coalesce(w.year, 0) >= extract(year from now()) - 1 rec from work_feat f join work w on w.id = f.work_id where p_do in ('tmdb', 'award')
      union all select p.id, 'person', p.tmdb_id::bigint, f.aw_at, false from feat_person f join people p on p.id = f.person_id where p_do = 'person' and p.tmdb_id is not null) q
    where at is null or at < now() - case when rec then interval '25 days' when p_do = 'tmdb' then interval '365 days' else interval '180 days' end
    order by at nulls first, id limit least(greatest(p_n, 1), 3000)) z $$;
create or replace function public.feat_tmdb_put(p jsonb) returns int language sql security definer set search_path to 'public' as $$
  with r as (update work_feat f set en = coalesce(x->>'en', f.en), votes = coalesce((x->>'votes')::int, f.votes), rating = coalesce((x->>'rating')::real, f.rating), revenue = coalesce((x->>'revenue')::bigint, f.revenue), tm_at = now()
    from jsonb_array_elements(p) x where f.work_id = (x->>'id')::bigint returning 1) select count(*)::int from r $$;
create or replace function public.feat_award_put(p_seen bigint[], p_person boolean, p jsonb) returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  -- 두 경우를 나눠 적음(한 조인에 case로 묶으면 인덱스를 못 써 work 전체를 줄마다 읽음)
  insert into work_award(work_id, qid, year, person_id, label)
    select distinct on (1, 2, 3, 4) * from (
      select w.id, x->>'q', coalesce((x->>'y')::int, 0), (x->>'p')::bigint, x->>'l' from jsonb_array_elements(p) x join work w on w.media = x->>'m' and w.tmdb_id = (x->>'t')::int where p_person and (x->>'p') is not null and x->>'q' ~ '^Q\d+$'
      union all
      select w.id, x->>'q', coalesce((x->>'y')::int, 0), 0::bigint, x->>'l' from jsonb_array_elements(p) x join work w on w.id = (x->>'w')::bigint where not p_person and x->>'q' ~ '^Q\d+$') z
    on conflict (work_id, qid, year, person_id) do update set label = coalesce(excluded.label, work_award.label);
  get diagnostics n = row_count;
  if p_person then update feat_person set aw_at = now() where person_id = any(p_seen); else update work_feat set aw_at = now() where work_id = any(p_seen); end if;
  return n;
end $$;
create or replace function public.feat_box_next(p_n int) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(d), '[]') from (select d::date d from generate_series(date '2003-11-16', (now() at time zone 'Asia/Seoul')::date - 8, interval '7 days') d where d::date not in (select day from feat_box_day) order by d desc limit least(greatest(p_n, 1), 400)) z $$;
create or replace function public.feat_box_put(p_day date, p jsonb) returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  insert into kobis_peak(movie_cd, nm, open_dt, audi) select distinct on (x->>'c') x->>'c', x->>'n', (x->>'o')::date, (x->>'a')::bigint from jsonb_array_elements(p) x where coalesce(x->>'c', '') <> '' order by x->>'c'
    on conflict (movie_cd) do update set audi = greatest(kobis_peak.audi, excluded.audi), open_dt = coalesce(kobis_peak.open_dt, excluded.open_dt);
  get diagnostics n = row_count;
  insert into feat_box_day(day) values (p_day) on conflict do nothing;
  return n;
end $$;
revoke all on function public.feat_seed(), public.feat_todo(text, int), public.feat_tmdb_put(jsonb), public.feat_award_put(bigint[], boolean, jsonb), public.feat_box_next(int), public.feat_box_put(date, jsonb) from public, anon, authenticated;
grant execute on function public.feat_seed(), public.feat_todo(text, int), public.feat_tmdb_put(jsonb), public.feat_award_put(bigint[], boolean, jsonb), public.feat_box_next(int), public.feat_box_put(date, jsonb) to service_role;
