-- 배우 사진 얼굴 위치(12/2 사진 연출 원칙). 값은 모두 원본 대비 비율(0~1)
-- fx,fy,fw,fh: 얼굴 박스(눈썹 위~턱), ex,ey: 두 눈 가운데. w,h: 원본 픽셀 크기(해상도 판단용)
create table if not exists public.img_face (
  path text primary key,           -- TMDB 파일 이름(예: abc.jpg)
  w int, h int,
  fx real, fy real, fw real, fh real, ex real, ey real,
  n int default 0,                 -- 찾은 얼굴 수(0이면 얼굴 없음)
  at timestamptz default now()
);
alter table public.img_face enable row level security;
create table if not exists public.img_face_req (path text primary key, at timestamptz default now());
alter table public.img_face_req enable row level security;

-- 화면에 나온 사진의 얼굴 위치 묶음 조회(없는 것은 요청 목록에 쌓음)
create or replace function public.face_get(paths text[])
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare p text[] := (select array_agg(distinct x) from unnest(paths[1:120]) x where x ~ '^[A-Za-z0-9_-]{8,40}\.(jpg|png)$');
begin
  if p is null then return '{}'::jsonb; end if;
  insert into img_face_req(path) select x from unnest(p) x
    where not exists(select 1 from img_face f where f.path=x) on conflict do nothing;
  return coalesce((select jsonb_object_agg(path, jsonb_build_array(w,h,fx,fy,fw,fh,ex,ey,n)) from img_face where path = any(p)), '{}'::jsonb);
end $$;
grant execute on function public.face_get(text[]) to anon, authenticated;

-- 얼굴 검출 일괄 작업이 처리할 목록(요청된 것 먼저, 그다음 캐시에 있는 배우 사진)
create or replace function public.face_todo(lim int default 500)
returns setof text language sql stable security definer set search_path to 'public' as $$
  with src as (
    select path, 0 pr from img_face_req
    union all select substring(url from '/([A-Za-z0-9_-]+\.(?:jpg|png))'), 1 from tmdb_cache where k like 'p:%'
    union all select substring(photo from '/([A-Za-z0-9_-]+\.(?:jpg|png))'), 1 from actor_meta
    union all select substring(url::jsonb->>'p' from '/([A-Za-z0-9_-]+\.(?:jpg|png))'), 2 from tmdb_cache where k like 'orig:%' and url like '{%')
  select path from (select path, min(pr) pr from src where path is not null group by 1) s
  where not exists(select 1 from img_face f where f.path=s.path)
  order by pr limit least(coalesce(lim,500),2000)
$$;
grant execute on function public.face_todo(int) to anon, authenticated;

-- 일괄 검출 결과 넣기. 토큰은 ops_secret(k='face_tok')에만 있고(정책 없음, 아무도 못 읽음) 저장소에는 없음
create table if not exists public.ops_secret (k text primary key, v text);
alter table public.ops_secret enable row level security;
create or replace function public.face_put(rows jsonb, tok text)
returns int language plpgsql security definer set search_path to 'public' as $$
declare c int;
begin
  if tok is null or tok <> (select v from ops_secret where k='face_tok') then raise exception 'no'; end if;
  insert into img_face(path,w,h,fx,fy,fw,fh,ex,ey,n,at)
  select r->>'path', (r->>'w')::int, (r->>'h')::int, (r->>'fx')::real, (r->>'fy')::real, (r->>'fw')::real, (r->>'fh')::real,
         (r->>'ex')::real, (r->>'ey')::real, coalesce((r->>'n')::int,0), now()
  from jsonb_array_elements(rows) r where r->>'path' ~ '^[A-Za-z0-9_-]{8,40}\.(jpg|png)$' and r->>'err' is null
  on conflict on constraint img_face_pkey do update set w=excluded.w,h=excluded.h,fx=excluded.fx,fy=excluded.fy,fw=excluded.fw,fh=excluded.fh,ex=excluded.ex,ey=excluded.ey,n=excluded.n,at=now();
  get diagnostics c = row_count;
  delete from img_face_req q where exists(select 1 from img_face f where f.path=q.path);
  return c;
end $$;
grant execute on function public.face_put(jsonb,text) to anon;
