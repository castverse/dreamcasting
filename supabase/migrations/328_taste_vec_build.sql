-- 328 취향 지도 7단계 앞부분(#33, 12/9 David 승인): attr_v1 벡터 밤 작업
-- 등급 C 기술(새 함수 1개, cron 1개. 표와 열은 바꾸지 않음. 286의 entity_vec, model_run에 씀)
-- taste_vec_build(): 배역과 배우의 4축(ax_wc, ax_ld, ax_mp, ax_ga 순서, -1~1)을 entity_vec(attr_v1)에 다시 계산
--   배역: entity_attr_best의 ax_* 값(사람 검수 > 유저 > 계산 > AI)을 먼저, 빈 축은 roles.rtype 코드의 부호(+-1)로 채움
--   배우: entity_attr_best의 ax_* 값을 먼저, 빈 축은 필모 배역 유형 평균(_taste_ft_axes, 3편 이상)으로 채움
--   n_support = 속성 값 수 + 코드(배역 1) 또는 필모 편수(배우). 네 축이 모두 0이거나 근거가 없으면 넣지 않음
--   부호: 벡터 공간 attr_v1은 W, L, M, G 쪽이 +1(taste_recompute 255, _taste_ft_axes 301, user_taste와 같은 방향).
--     attr_def(260) 설명은 -1이 W, L, M, G이므로 entity_attr 값은 부호를 뒤집어 넣음. vec_space 메모에도 적음
--   근거가 없는 축은 0(clamp는 값이 있을 때만. greatest, least는 null을 건너뛰므로 그대로 쓰면 +1이 됨)
--   숨긴(hidden) 줄은 덮어쓰지 않음. 단 이 함수가 자동으로 숨긴 줄(n_support 0, run_id 있음)은 근거가 돌아오면 되살림
--   근거가 사라진 줄(이번 실행에서 다시 쓰지 않은 attr_v1 줄 중 run_id가 있는 것: rtype이 지워진 배역, 합쳐지거나 막히거나 세상을 떠난 배우,
--     필모가 3편 아래로 준 배우)은 hidden true, n_support 0으로 숨김(삭제 없음). entity_vec_put이 쓴 줄(run_id 없음)은 건드리지 않음
--   실행마다 model_run(kind build)에 줄 수와 결과, 실패하면 ok false와 오류 문구를 남김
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
  n_stale int := 0;
  err text;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  if not coalesce((select (c.v->>'on')::boolean from app_config c where c.k = 'taste_vec'), false) then
    return jsonb_build_object('off', true);
  end if;
  -- 같은 때 두 번 돌지 않게
  if not pg_try_advisory_xact_lock(hashtext('taste_vec_build')) then return jsonb_build_object('busy', true); end if;

  begin
    insert into model_run(kind, space, params)
      values ('build', 'attr_v1', jsonb_build_object('v', 2, 'sign', 'W L M G = +1', 'role', 'attr(-x) > rtype', 'actor', 'attr(-x) > film_type(3+)'))
      returning id into rid;

    -- 배역
    with a as (
      select b.entity_id,
        -(max(b.num) filter (where b.key = 'ax_wc')) wc, -(max(b.num) filter (where b.key = 'ax_ld')) ld,
        -(max(b.num) filter (where b.key = 'ax_mp')) mp, -(max(b.num) filter (where b.key = 'ax_ga')) ga,
        count(b.num) filter (where b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')) n
      from entity_attr_best b where b.entity = 'role' and b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')
      group by b.entity_id
    ), r as (
      select r.id::text entity_id,
        case when r.rtype ~ '^[WC][LD][MP][GA]$' then r.rtype end code
      from roles r
    ), m0 as (
      select r.entity_id,
        coalesce(a.wc, case substr(r.code, 1, 1) when 'W' then 1 when 'C' then -1 end) wc,
        coalesce(a.ld, case substr(r.code, 2, 1) when 'L' then 1 when 'D' then -1 end) ld,
        coalesce(a.mp, case substr(r.code, 3, 1) when 'M' then 1 when 'P' then -1 end) mp,
        coalesce(a.ga, case substr(r.code, 4, 1) when 'G' then 1 when 'A' then -1 end) ga,
        coalesce(a.n, 0) + case when r.code is not null then 1 else 0 end n
      from r left join a on a.entity_id = r.entity_id
      where a.entity_id is not null or r.code is not null
    ), m as (
      select entity_id, n,
        case when wc is null then 0 else greatest(-1, least(1, wc)) end::real wc,
        case when ld is null then 0 else greatest(-1, least(1, ld)) end::real ld,
        case when mp is null then 0 else greatest(-1, least(1, mp)) end::real mp,
        case when ga is null then 0 else greatest(-1, least(1, ga)) end::real ga
      from m0
    ), ins as (
      insert into entity_vec as e (entity, entity_id, space, vec, n_support, run_id, built_at, hidden)
      select 'role', m.entity_id, 'attr_v1', array[m.wc, m.ld, m.mp, m.ga]::real[]::vector, m.n, rid, now(), false
        from m
       where m.n > 0 and abs(m.wc) + abs(m.ld) + abs(m.mp) + abs(m.ga) > 0
      on conflict (entity, entity_id, space) do update set vec = excluded.vec, n_support = excluded.n_support, run_id = excluded.run_id, built_at = now(), hidden = false
        where not e.hidden or (e.n_support = 0 and e.run_id is not null)
      returning 1
    )
    select count(*) into n_role from ins;

    -- 배우(막힌 배우, 세상을 떠난 배우, 합쳐진 줄은 뺌)
    with a as (
      select b.entity_id,
        -(max(b.num) filter (where b.key = 'ax_wc')) wc, -(max(b.num) filter (where b.key = 'ax_ld')) ld,
        -(max(b.num) filter (where b.key = 'ax_mp')) mp, -(max(b.num) filter (where b.key = 'ax_ga')) ga,
        count(b.num) filter (where b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')) n
      from entity_attr_best b where b.entity = 'actor' and b.key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga')
      group by b.entity_id
    ), f as (
      select f.person_id::text entity_id,
        avg(case substr(f.code, 1, 1) when 'W' then 1 else -1 end) wc,
        avg(case substr(f.code, 2, 1) when 'L' then 1 else -1 end) ld,
        avg(case substr(f.code, 3, 1) when 'M' then 1 else -1 end) mp,
        avg(case substr(f.code, 4, 1) when 'G' then 1 else -1 end) ga,
        count(*)::int n
      from film_type f
      where f.code ~ '^[WC][LD][MP][GA]$'
      group by f.person_id having count(*) >= 3
    ), m0 as (
      select coalesce(a.entity_id, f.entity_id) entity_id,
        coalesce(a.wc, f.wc) wc, coalesce(a.ld, f.ld) ld, coalesce(a.mp, f.mp) mp, coalesce(a.ga, f.ga) ga,
        coalesce(a.n, 0) + coalesce(f.n, 0) n
      from a full join f on f.entity_id = a.entity_id
    ), m as (
      select entity_id, n,
        case when wc is null then 0 else greatest(-1, least(1, wc)) end::real wc,
        case when ld is null then 0 else greatest(-1, least(1, ld)) end::real ld,
        case when mp is null then 0 else greatest(-1, least(1, mp)) end::real mp,
        case when ga is null then 0 else greatest(-1, least(1, ga)) end::real ga
      from m0
    ), ins as (
      insert into entity_vec as e (entity, entity_id, space, vec, n_support, run_id, built_at, hidden)
      select 'actor', m.entity_id, 'attr_v1', array[m.wc, m.ld, m.mp, m.ga]::real[]::vector, m.n, rid, now(), false
        from m join people p on p.id::text = m.entity_id
       where p.merged_into is null and not coalesce(p.blocked, false) and p.died is null
         and m.n > 0 and abs(m.wc) + abs(m.ld) + abs(m.mp) + abs(m.ga) > 0
      on conflict (entity, entity_id, space) do update set vec = excluded.vec, n_support = excluded.n_support, run_id = excluded.run_id, built_at = now(), hidden = false
        where not e.hidden or (e.n_support = 0 and e.run_id is not null)
      returning 1
    )
    select count(*) into n_actor from ins;

    -- 근거가 사라진 줄 숨김(이 함수가 쓴 줄만, 삭제 없음)
    with h as (
      update entity_vec e set hidden = true, n_support = 0
       where e.space = 'attr_v1' and e.entity in ('role', 'actor') and not e.hidden
         and e.run_id is not null and e.run_id <> rid
      returning 1
    )
    select count(*) into n_stale from h;

    update model_run set n_rows = n_role + n_actor, built_at = now(), ok = true,
      metrics = jsonb_build_object('role', n_role, 'actor', n_actor, 'stale_hidden', n_stale,
        'total', (select count(*) from entity_vec where space = 'attr_v1' and not hidden))
     where id = rid;
  exception when others then
    get stacked diagnostics err = message_text;
    insert into model_run(kind, space, params, ok, note, built_at)
      values ('build', 'attr_v1', jsonb_build_object('v', 2), false, left(err, 500), now());
    return jsonb_build_object('error', left(err, 200));
  end;
  return jsonb_build_object('run', rid, 'role', n_role, 'actor', n_actor, 'stale_hidden', n_stale);
end;
$function$;
revoke execute on function public.taste_vec_build() from public, anon, authenticated;
comment on function public.taste_vec_build() is '취향 지도 attr_v1 벡터 다시 계산(#33 7단계). 스위치 taste_vec, service role과 cron만. W L M G = +1';

-- 공간 메모에 부호 규칙을 적음(286에서 만든 한 줄)
update public.vec_space set note = '속성 기반 4축. 차원 순서 ax_wc, ax_ld, ax_mp, ax_ga. 부호는 W, L, M, G 쪽이 +1, C, D, P, A 쪽이 -1(user_taste와 같은 방향, attr_def 값은 뒤집어 넣음). user는 탈퇴 연동과 개인정보처리방침 반영 뒤 별도 마이그레이션으로 entities에 더함. dims는 바꾸지 않고 새 공간을 만듦'
 where space = 'attr_v1';

-- 배우 4축 속성 설명에도 배역과 같은 부호를 적음(나중에 배우 값을 쓰는 작업이 W = +1로 넣어 뒤집히지 않게)
update public.attr_def set note = case key
    when 'ax_wc' then '-1 따뜻함(W), 1 차가움(C). 배역 축과 같은 부호. 필모 배역 유형 분포에서 계산(derived)'
    when 'ax_ld' then '-1 밝음(L), 1 그늘(D). 배역 축과 같은 부호'
    when 'ax_mp' then '-1 머리(M), 1 몸(P). 배역 축과 같은 부호'
    when 'ax_ga' then '-1 지킨다(G), 1 쥔다(A). 배역 축과 같은 부호' end
 where entity = 'actor' and key in ('ax_wc', 'ax_ld', 'ax_mp', 'ax_ga');

-- 매일 한 번(한국 시간 새벽 4시 43분). 스위치가 꺼져 있으면 아무것도 하지 않음
select cron.schedule('dc-taste-vec', '43 19 * * *', $$select public.taste_vec_build()$$);
