-- 작품 찾기: 열린 판과 아직 판이 없는 작품을 제목으로 찾음. 오타가 있어도 비슷한 제목을 추천
-- 유사도: 공백과 문장부호를 뺀 제목끼리 포함 관계면 1, 아니면 두 글자씩 겹치는 비율과 글자 겹침 비율(x0.8) 중 큰 값. 한글 음절 오타(도꺠비)도 잡음
create or replace function public.dc_norm(t text) returns text language sql immutable as $$
  select regexp_replace(lower(coalesce(t,'')), '[[:space:][:punct:]《》「」『』·]', '', 'g') $$;
create or replace function public.dc_bi(t text) returns text[] language sql immutable as $$
  select coalesce(array(select distinct substr(x, i, 2) from (select dc_norm(t) x) z, generate_series(1, greatest(char_length(x) - 1, 1)) i where char_length(x) > 0), '{}') $$;
create or replace function public.dc_uni(t text) returns text[] language sql immutable as $$
  select coalesce(array(select distinct substr(x, i, 1) from (select dc_norm(t) x) z, generate_series(1, char_length(x)) i), '{}') $$;
create or replace function public.dc_sim(a text, b text) returns real language sql immutable as $$
  select case when dc_norm(a) = '' or dc_norm(b) = '' then 0
    when strpos(dc_norm(b), dc_norm(a)) > 0 or strpos(dc_norm(a), dc_norm(b)) > 0 then 1
    else greatest(
      (2.0 * cardinality(array(select unnest(dc_bi(a)) intersect select unnest(dc_bi(b))))) / greatest(cardinality(dc_bi(a)) + cardinality(dc_bi(b)), 1),
      case when char_length(dc_norm(a)) >= 3 then .8 * (2.0 * cardinality(array(select unnest(dc_uni(a)) intersect select unnest(dc_uni(b))))) / greatest(cardinality(dc_uni(a)) + cardinality(dc_uni(b)), 1) else 0 end) end::real $$;

create or replace function public.work_search(q text) returns jsonb
language sql stable security definer set search_path = public as $$
  with qq as (select left(btrim(q), 40) s),
  tp as (
    select t.id, t.title, t.cat, coalesce(t.work->>'poster','') poster, t.closed_at is not null closed, t.work->>'tmdb_id' tmdb,
      greatest(dc_sim((select s from qq), t.title), dc_sim((select s from qq), coalesce(t.work->>'original',''))) sc
    from topics t where coalesce(t.opens_at, now()) <= now()),
  wk as (
    select w.key, w.title, w.year, w.poster, w.pop,
      greatest(dc_sim((select s from qq), w.title), dc_sim((select s from qq), coalesce(w.title_en,''))) sc
    from ip_work w where not exists (select 1 from tp where tp.tmdb = split_part(w.key, ':', 2) and tp.sc >= .4))
  select jsonb_build_object(
    'topics', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'cat', cat, 'poster', poster, 'closed', closed, 'sc', round(sc::numeric, 2)) order by closed, sc desc) from (select * from tp where sc >= .4 order by sc desc limit 8) a), '[]'),
    'works', coalesce((select jsonb_agg(jsonb_build_object('key', key, 'title', title, 'year', year, 'poster', poster, 'sc', round(sc::numeric, 2)) order by sc desc, pop desc nulls last) from (select * from wk where sc >= .4 order by sc desc, pop desc nulls last limit 8) b), '[]'),
    'actor', (select jsonb_build_object('id', p.id, 'name', p.name) from people p where p.name = (select s from qq) or (select s from qq) = any(p.aliases) order by p.pop desc nulls last limit 1)) $$;
grant execute on function public.work_search(text) to anon, authenticated;
