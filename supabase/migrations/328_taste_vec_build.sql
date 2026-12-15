-- 328 취향 지도 7단계 앞부분(#33, 12/9 David 승인): attr_v1 벡터 밤 작업
-- 등급 C 기술(새 함수 1개, cron 1개. 표와 열은 바꾸지 않음. 286의 entity_vec, model_run에 씀)
-- taste_vec_build(): 배역과 배우의 4축(ax_wc, ax_ld, ax_mp, ax_ga 순서, -1~1)을 entity_vec(attr_v1)에 다시 계산
--   배역: entity_attr_best의 ax_* 값(사람 검수 > 유저 > 계산 > AI)을 먼저, 빈 축은 roles.rtype 코드의 부호(+-1)로 채움
--   배우: entity_attr_best의 ax_* 값을 먼저, 빈 축은 필모 배역 유형 평균(_taste_ft_axes, 3편 이상)으로 채움
--   n_support = 속성 값 수 + 코드(배역 1) 또는 필모 편수(배우). 네 축이 모두 0이거나 근거가 없으면 넣지 않음
--   숨긴(hidden) 줄은 덮어쓰지 않음(entity_vec_put과 같은 규칙). 실행마다 model_run(kind build)에 줄 수와 결과를 남김
-- 안전장치: 스위치 app_config taste_vec(286, 꺼짐)이 켜져야 일함. service role과 서버 직접 접속(cron)만. 삭제 없음
-- 남은 일(같은 이슈 7단계 뒤쪽): 유저 벡터(탈퇴 연동과 개인정보처리방침 반영 뒤), taste_neighbors를 #32 4단계 추천 점수에 연결
-- 되돌리기: down/328_taste_vec_build.down.sql

create or replace function public.taste_vec_build()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  rid bigint;
  n_role int := 0;
  n_actor int := 0;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  if not coalesce((select (c.v->>'on')::boolean from app_config c where c.k = 'taste_vec'), false) then
    return jsonb_build_object('off', true);
  end if;
  -- 같은 때 두 번 돌지 않게
  if not pg_try_advisory_xact_lock(hashtext('taste_vec_build')) then return jsonb_build_object('busy', true); end if;

  insert into model_run(kind, space, params)
    values ('build', 'attr_v1', jsonb_build_object('v', 1, 'role', 'attr > rtype', 'actor', 'attr > film_type(3+)'))
    returning id into rid;

  -- 배역
  with a as (
    select b.entity_id,
      max(b.num) filter (where b.key = 'ax_wc') wc, max(b.num) filter (where b.key = 'ax_ld') ld,
      max(b.num) filter (where b.key = 'ax_mp') mp, max(b.num) filter (where b.key = 'ax_ga') ga,
      count(b.num) filter (where b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')) n
    from entity_attr_best b where b.entity = 'role' and b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')
    group by b.entity_id
  ), r as (
    select r.id::text entity_id,
      case when r.rtype ~ '^[WC][LD][MP][GA]$' then r.rtype end code
    from roles r
  ), m as (
    select coalesce(a.entity_id, r.entity_id) entity_id,
      greatest(-1, least(1, coalesce(a.wc, case substr(r.code, 1, 1) when 'W' then 1 when 'C' then -1 end)))::real wc,
      greatest(-1, least(1, coalesce(a.ld, case substr(r.code, 2, 1) when 'L' then 1 when 'D' then -1 end)))::real ld,
      greatest(-1, least(1, coalesce(a.mp, case substr(r.code, 3, 1) when 'M' then 1 when 'P' then -1 end)))::real mp,
      greatest(-1, least(1, coalesce(a.ga, case substr(r.code, 4, 1) when 'G' then 1 when 'A' then -1 end)))::real ga,
      coalesce(a.n, 0) + case when r.code is not null then 1 else 0 end n
    from r left join a on a.entity_id = r.entity_id
    where a.entity_id is not null or r.code is not null
  ), ins as (
    insert into entity_vec as e (entity, entity_id, space, vec, n_support, run_id, built_at)
    select 'role', m.entity_id, 'attr_v1', array[coalesce(m.wc, 0), coalesce(m.ld, 0), coalesce(m.mp, 0), coalesce(m.ga, 0)]::real[]::vector, m.n, rid, now()
      from m
     where abs(coalesce(m.wc, 0)) + abs(coalesce(m.ld, 0)) + abs(coalesce(m.mp, 0)) + abs(coalesce(m.ga, 0)) > 0
    on conflict (entity, entity_id, space) do update set vec = excluded.vec, n_support = excluded.n_support, run_id = excluded.run_id, built_at = now()
      where not e.hidden
    returning 1
  )
  select count(*) into n_role from ins;

  -- 배우
  with a as (
    select b.entity_id,
      max(b.num) filter (where b.key = 'ax_wc') wc, max(b.num) filter (where b.key = 'ax_ld') ld,
      max(b.num) filter (where b.key = 'ax_mp') mp, max(b.num) filter (where b.key = 'ax_ga') ga,
      count(b.num) filter (where b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')) n
    from entity_attr_best b where b.entity = 'actor' and b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')
    group by b.entity_id
  ), f as (
    select f.person_id::text entity_id,
      avg(case substr(f.code, 1, 1) when 'W' then 1 else -1 end)::real wc,
      avg(case substr(f.code, 2, 1) when 'L' then 1 else -1 end)::real ld,
      avg(case substr(f.code, 3, 1) when 'M' then 1 else -1 end)::real mp,
      avg(case substr(f.code, 4, 1) when 'G' then 1 else -1 end)::real ga,
      count(*)::int n
    from film_type f
    where f.code ~ '^[WC][LD][MP][GA]$'
    group by f.person_id having count(*) >= 3
  ), m as (
    select coalesce(a.entity_id, f.entity_id) entity_id,
      greatest(-1, least(1, coalesce(a.wc, f.wc)))::real wc, greatest(-1, least(1, coalesce(a.ld, f.ld)))::real ld,
      greatest(-1, least(1, coalesce(a.mp, f.mp)))::real mp, greatest(-1, least(1, coalesce(a.ga, f.ga)))::real ga,
      coalesce(a.n, 0) + coalesce(f.n, 0) n
    from a full join f on f.entity_id = a.entity_id
  ), ins as (
    insert into entity_vec as e (entity, entity_id, space, vec, n_support, run_id, built_at)
    select 'actor', m.entity_id, 'attr_v1', array[coalesce(m.wc, 0), coalesce(m.ld, 0), coalesce(m.mp, 0), coalesce(m.ga, 0)]::real[]::vector, m.n, rid, now()
      from m join people p on p.id::text = m.entity_id
     where p.merged_into is null
       and abs(coalesce(m.wc, 0)) + abs(coalesce(m.ld, 0)) + abs(coalesce(m.mp, 0)) + abs(coalesce(m.ga, 0)) > 0
    on conflict (entity, entity_id, space) do update set vec = excluded.vec, n_support = excluded.n_support, run_id = excluded.run_id, built_at = now()
      where not e.hidden
    returning 1
  )
  select count(*) into n_actor from ins;

  update model_run set n_rows = n_role + n_actor, built_at = now(), ok = true,
    metrics = jsonb_build_object('role', n_role, 'actor', n_actor,
      'total', (select count(*) from entity_vec where space = 'attr_v1' and not hidden))
   where id = rid;
  return jsonb_build_object('run', rid, 'role', n_role, 'actor', n_actor);
end;
$function$;
revoke execute on function public.taste_vec_build() from public, anon, authenticated;
comment on function public.taste_vec_build() is '취향 지도 attr_v1 벡터 다시 계산(#33 7단계). 스위치 taste_vec, service role과 cron만';

-- 매일 한 번(한국 시간 새벽 4시 43분). 스위치가 꺼져 있으면 아무것도 하지 않음
select cron.schedule('dc-taste-vec', '43 19 * * *', $$select public.taste_vec_build()$$);
