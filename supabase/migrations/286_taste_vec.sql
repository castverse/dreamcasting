-- 286 취향 지도 DB 6, 8단계 (#33, 12/9 David 승인). 설계: 프로젝트 문서 dreamcasting/taste-profiling-2026-12-09.md 9장
-- 등급 C 기술(확장 설치, 새 표 3개, 새 함수 3개). 기존 표와 함수는 건드리지 않음
-- 6. 벡터 저장 entity_vec(pgvector): 공간(space)마다 차원이 다르므로 vec 열은 차원 없는 vector로 두고, 공간 사전 vec_space의 dims와 트리거로 맞춤.
--    근접 검색 인덱스는 공간마다 부분 식 인덱스(vec::vector(dims), 코사인). attr_v1부터, 나중에 cooc_v1, hybrid_v1은 공간 줄과 인덱스만 더함
--    attr_v1 = 4축(ax_wc, ax_ld, ax_mp, ax_ga 순서, -1~1). 배역, 배우, 유저가 같은 좌표에 놓임(작품은 7단계에서 투영 방식을 정한 뒤)
-- 8. 모델 기록 model_run: 벡터 만들기(build)와 주간 검증(eval, 마지막 표 맞히기 vs 인기순)
-- 안전장치: 스위치 app_config taste_vec(꺼짐)이 켜져야 entity_vec_put이 쓰고 taste_neighbors가 결과를 냄.
--   user 벡터는 아직 받지 않음(탈퇴 처리와 개인정보처리방침 반영이 먼저, C 사업). 삭제 대신 숨김(hidden)
--   표와 함수는 service role과 서버 직접 접속만. anon, authenticated는 읽지도 부르지도 못함
-- 번호: 적용 직전 git fetch 후 마지막 번호 다음으로 다시 확인

create extension if not exists vector with schema extensions;

insert into public.app_config(k, v) values ('taste_vec', '{"on": false}'::jsonb) on conflict (k) do nothing;

create table if not exists public.vec_space (
  space text primary key check (space ~ '^[a-z][a-z0-9_]{1,30}$'),
  dims int not null check (dims between 1 and 2000),
  entities text[] not null check (entities <@ array['role', 'actor', 'work', 'user']::text[] and cardinality(entities) > 0),
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
alter table public.vec_space enable row level security;
revoke all on public.vec_space from anon, authenticated;

insert into public.vec_space(space, dims, entities, note) values
  ('attr_v1', 4, array['role', 'actor'], '속성 기반 4축. 차원 순서 ax_wc, ax_ld, ax_mp, ax_ga(-1~1). 7단계 밤 작업이 entity_attr_best에서 계산. user는 탈퇴 연동과 개인정보처리방침 반영 뒤 별도 마이그레이션으로 entities에 더함. dims는 바꾸지 않고 새 공간을 만듦')
on conflict (space) do nothing;

create table if not exists public.model_run (
  id bigserial primary key,
  kind text not null check (kind in ('build', 'eval')),
  space text references public.vec_space(space),
  params jsonb not null default '{}'::jsonb,   -- 가중치, 버전, 대상 범위
  metrics jsonb not null default '{}'::jsonb,  -- build: 줄 수, 빠진 수 / eval: hit5, hit5_pop(인기순), n_users, n_votes
  n_rows int,
  started_at timestamptz not null default now(),
  built_at timestamptz,
  ok boolean,
  note text
);
create index if not exists model_run_kind on public.model_run(kind, space, started_at desc);
alter table public.model_run enable row level security;
revoke all on public.model_run from anon, authenticated;
revoke all on sequence public.model_run_id_seq from anon, authenticated;

create table if not exists public.entity_vec (
  entity text not null check (entity in ('role', 'actor', 'work', 'user')),
  entity_id text not null,  -- role: roles.id, actor: people.id, work: topics.id 또는 work 키, user: uuid
  space text not null references public.vec_space(space),
  vec extensions.vector not null,
  n_support int not null default 0,  -- 벡터를 만든 근거 수(속성 수, 표 수)
  run_id bigint references public.model_run(id),
  built_at timestamptz not null default now(),
  hidden boolean not null default false,
  primary key (entity, entity_id, space)
);
alter table public.entity_vec enable row level security;
revoke all on public.entity_vec from anon, authenticated;

-- 공간 사전과 맞는지 검사(차원, 대상 종류)
create or replace function public.entity_vec_check_t() returns trigger
language plpgsql set search_path to 'public', 'extensions' as $$
declare s vec_space;
begin
  select * into s from vec_space where space = new.space;
  if s.space is null then raise exception 'space 없음'; end if;
  if not (new.entity = any(s.entities)) then raise exception 'entity %는 공간 %에 없음', new.entity, new.space; end if;
  if vector_dims(new.vec) <> s.dims then raise exception '차원 %, 공간 %는 %', vector_dims(new.vec), new.space, s.dims; end if;
  -- 코사인 공간이라 영벡터는 검색에서 빠지고 거리가 NaN이 됨. 근거 없는 대상은 넣지 않음
  if vector_norm(new.vec) = 0 then raise exception '영벡터는 넣지 않음'; end if;
  return new;
end $$;
revoke execute on function public.entity_vec_check_t() from public, anon, authenticated;
drop trigger if exists entity_vec_check on public.entity_vec;
create trigger entity_vec_check before insert or update of vec, space, entity on public.entity_vec for each row execute function public.entity_vec_check_t();

-- attr_v1 근접 검색 인덱스(코사인). 새 공간을 더할 때 같은 모양으로 하나씩 더함
create index if not exists entity_vec_attr_v1_hnsw on public.entity_vec
  using hnsw ((vec::extensions.vector(4)) extensions.vector_cosine_ops)
  where space = 'attr_v1' and not hidden;
create index if not exists entity_vec_space on public.entity_vec(space, entity) where not hidden;

-- 벡터 쓰기(7단계 밤 작업용). service role이나 서버 직접 접속만, 스위치가 켜져야 씀. user는 아직 받지 않음
create or replace function public.entity_vec_put(p_entity text, p_id text, p_space text, p_vals real[], p_support int default 0, p_run bigint default null)
returns boolean language plpgsql security definer set search_path to 'public', 'extensions' as $$
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  if not coalesce((select (c.v->>'on')::boolean from app_config c where c.k = 'taste_vec'), false) then return false; end if;
  if p_entity = 'user' then raise exception 'user 벡터는 아직 받지 않음'; end if;
  if p_vals is null or array_position(p_vals, null) is not null then raise exception 'vals'; end if;
  insert into entity_vec(entity, entity_id, space, vec, n_support, run_id, built_at)
    values (p_entity, p_id, p_space, p_vals::vector, coalesce(p_support, 0), p_run, now())
  on conflict (entity, entity_id, space) do update set vec = excluded.vec, n_support = excluded.n_support, run_id = excluded.run_id, built_at = now()
    where not entity_vec.hidden;
  return found;
end $$;
revoke execute on function public.entity_vec_put(text, text, text, real[], int, bigint) from public, anon, authenticated;

-- 가장 가까운 대상 k개(7단계에서 #32 4단계 추천 점수에 연결). p_target이 null이면 모든 종류
create or replace function public.taste_neighbors(p_entity text, p_id text, p_k int default 10, p_space text default 'attr_v1', p_target text default null)
returns table(entity text, entity_id text, dist double precision, n_support int)
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare q vector;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  if not coalesce((select (c.v->>'on')::boolean from app_config c where c.k = 'taste_vec'), false) then return; end if;
  select e.vec into q from entity_vec e where e.entity = p_entity and e.entity_id = p_id and e.space = p_space and not e.hidden;
  if q is null then return; end if;
  -- HNSW는 대상 종류와 자기 제외 필터를 스캔 뒤에 거르므로 후보를 넉넉히 훑음
  perform set_config('hnsw.ef_search', greatest(40, least(coalesce(p_k, 10), 100) * 10)::text, true);
  if p_space = 'attr_v1' then
    -- 인덱스 식과 같은 모양이어야 인덱스를 씀
    return query
      select e.entity, e.entity_id, (e.vec::vector(4) <=> q::vector(4))::double precision, e.n_support
        from entity_vec e
       where e.space = 'attr_v1' and not e.hidden
         and not (e.entity = p_entity and e.entity_id = p_id)
         and (p_target is null or e.entity = p_target)
       order by e.vec::vector(4) <=> q::vector(4)
       limit greatest(1, least(coalesce(p_k, 10), 100));
  else
    return query
      select e.entity, e.entity_id, (e.vec <=> q)::double precision, e.n_support
        from entity_vec e
       where e.space = p_space and not e.hidden
         and not (e.entity = p_entity and e.entity_id = p_id)
         and (p_target is null or e.entity = p_target)
       order by e.vec <=> q
       limit greatest(1, least(coalesce(p_k, 10), 100));
  end if;
end $$;
revoke execute on function public.taste_neighbors(text, text, int, text, text) from public, anon, authenticated;

comment on table public.entity_vec is '취향 지도 벡터(#33 6단계). 공간 사전 vec_space와 차원을 맞춤. 스위치 taste_vec. user는 아직 받지 않음';
comment on table public.model_run is '취향 모델 기록(#33 8단계). build: 벡터 만들기, eval: 주간 검증(마지막 표 맞히기 vs 인기순)';
