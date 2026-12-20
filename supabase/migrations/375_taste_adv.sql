-- 375 취향 지도 9단계(#33, 12/9 David 승인): 고도화 스위치와 코드만, 꺼 둔 채
-- 등급 C 기술(새 표 1개, 새 함수 3개, 뷰 1개 바꿈. 기존 표와 열은 바꾸지 않음, 행 삭제 없음)
-- 기준(실제 유저 1,000명 또는 사람 단독 표 3만 개)에 닿기 전에는 아무것도 계산하지 않음. cron도 만들지 않음
-- 1) app_config taste_adv(새로 만듦, on false): users 1000, votes 30000, k 24, dims 64, min_support 5, min_cell 50
-- 사람 단독 표는 데이터 상품과 같은 mart.votes_human(AI 도움 표, AI가 낸 표 제외) + 테스트 계정 제외 + weight > 0
-- 2) taste_adv_status(p_notify): 실제 유저 수(사람 단독 표 1개 이상)와 사람 단독 표 수, 기준 도달 여부.
--    p_notify true이고 기준에 처음 닿으면 운영자에게 사이트 안 알림(kind health) 한 번, app_config taste_adv.notified에 시각
-- 3) taste_cooc_build(): cooc_v1(함께 고른 배우). 통계 동의자의 사람 단독 표로 한 사람이 고른 배우 묶음을 만들고,
--    많이 고른 배우 상위 dims명(앵커)과의 PPMI 값을 L2 정규화해 배우 벡터로 entity_vec(space cooc_v1)에 씀.
--    근거(고른 사람 수)가 min_support 미만인 배우는 넣지 않음. 이번에 쓰지 않은 cooc_v1 줄은 숨김(hidden, n_support 0, 삭제 없음).
--    사람이 숨긴 줄(run_id 없음)은 덮어쓰지 않음. 배우 단위 집계라 개인 데이터를 따로 남기지 않음
-- 4) taste_community_build(): 취향 공동체(k-means). 통계 동의(profile_private.stats_at)한 실제 유저만, user_taste 6값
--    (wc, ld, mp, ga, orig, star. 근거 0인 값은 0, -1~1로 자름). k = min(설정 k, 유저 수 / 50), 2 미만이면 계산하지 않음.
--    시작 중심은 user_id 해시 순(같은 데이터면 같은 결과), 최대 30번 반복. 결과는 taste_community(유저마다 한 줄)에.
--    이번에 빠진 유저(동의 철회, 테스트 계정이 됨 등)는 community -1, dist null로 지움(삭제 대신 값 비우기). 계정 삭제는 cascade
--    중심값과 크기는 model_run.metrics에(집계). 유저별 공동체는 서버 전용(T3), 화면과 MCP로 내보내지 않음
-- 5) mart.taste_community_pref: 372의 빈 뷰를 실제 집계로(공동체 x 배역 x 후보, 칸마다 50명 이상만, 동의자와 사람 단독 표만). 지금은 표가 비어 있어 빈 결과
-- 안전장치: 스위치 taste_adv(꺼짐)가 켜져야 두 build 함수가 일함. service role과 서버 직접 접속만. 같은 때 두 번 돌지 않게 advisory lock
-- 켤 때(기준 도달 + David 확인 뒤): update app_config set v = v || '{"on":true}' where k = 'taste_adv';
--   cron 예(user_taste는 읽을 때 계산하므로 먼저 밀린 계산을 비움): select cron.schedule('dc-taste-adv', '13 20 * * *', 'select public.taste_adv_status(true); select public.taste_recompute_dirty(5000); select public.taste_cooc_build(); select public.taste_community_build()');
--   두 build 함수는 실패하면 model_run ok false와 운영자 알림(kind health)을 남김(오류를 jsonb로 돌려주므로 cron 실패로는 안 잡힘)
--   공동체는 AI 회원(member_kind agent) 계정의 user_taste를 쓰지 않음(취향 값에 AI가 낸 표가 섞일 수 있어서)
-- 되돌리기: down/375_taste_adv.down.sql

insert into public.app_config(k, v) values ('taste_adv',
  jsonb_build_object('on', false, 'users', 1000, 'votes', 30000, 'k', 24, 'dims', 64, 'min_support', 5, 'min_cell', 50))
on conflict (k) do nothing;

insert into public.vec_space(space, dims, entities, active, note) values
  ('cooc_v1', 64, array['actor'], false, '함께 고른 배우(#33 9단계). 앵커 배우와의 PPMI, L2 정규화. 스위치 taste_adv'),
  ('community_v1', 6, array['user'], false, '취향 공동체 k-means 기록용(#33 9단계). 벡터는 저장하지 않고 model_run과 taste_community에만')
on conflict (space) do nothing;

create table if not exists public.taste_community (
  user_id uuid primary key references auth.users(id) on delete cascade,
  community integer not null,
  dist real,
  run_id bigint,
  built_at timestamptz not null default now()
);
alter table public.taste_community enable row level security;
revoke all on public.taste_community from public, anon, authenticated;
comment on table public.taste_community is '취향 공동체(#33 9단계). 통계 동의 실제 유저만, community -1은 이번 계산에서 빠짐. 서버 전용(T3), 화면과 MCP로 내보내지 않음';

create or replace function public.taste_adv_status(p_notify boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $function$
declare cfg jsonb; nu bigint; nv bigint; ready boolean;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select c.v into cfg from app_config c where c.k = 'taste_adv';
  select count(distinct v.user_id), count(*) into nu, nv
    from mart.votes_human v join profiles p on p.id = v.user_id
   where p.test_tag is null and coalesce(v.weight, 1) > 0;
  ready := nu >= coalesce((cfg->>'users')::bigint, 1000) or nv >= coalesce((cfg->>'votes')::bigint, 30000);
  if ready and coalesce(p_notify, false) and cfg is not null and cfg->>'notified' is null then
    insert into notices(user_id, kind, body, link)
      select id, 'health', left(format('취향 지도 고도화 기준에 닿았어요(실제 유저 %s명, 사람 표 %s개). 함께 고른 배우와 취향 공동체 계산을 켤지 정해 주세요(app_config taste_adv)', nu, nv), 300), 'admin.html'
        from profiles where is_admin;
    update app_config set v = v || jsonb_build_object('notified', now()) where k = 'taste_adv';
  end if;
  return jsonb_build_object('users', nu, 'votes', nv, 'ready', ready, 'on', coalesce((cfg->>'on')::boolean, false), 'notified', cfg->>'notified');
end;
$function$;
revoke execute on function public.taste_adv_status(boolean) from public, anon, authenticated;
comment on function public.taste_adv_status(boolean) is '취향 지도 고도화 기준 확인(#33 9단계). p_notify true면 처음 도달 때 운영자 알림 한 번. VOLATILE 유지(health_check 자동 호출 막기)';

create or replace function public.taste_cooc_build()
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public', 'extensions'
as $function$
declare cfg jsonb; d int; ms int; rid bigint; nu bigint; n_put int := 0; n_stale int := 0; n_anc int := 0; err text;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select c.v into cfg from app_config c where c.k = 'taste_adv';
  if not coalesce((cfg->>'on')::boolean, false) then return jsonb_build_object('off', true); end if;
  if not pg_try_advisory_xact_lock(hashtext('taste_cooc_build')) then return jsonb_build_object('busy', true); end if;
  -- 차원은 공간 사전(vec_space)을 따름. 설정과 다르면 쓰지 않음(차원이 섞이면 거리 계산이 깨짐)
  select s.dims into d from vec_space s where s.space = 'cooc_v1';
  if d is null or d <> coalesce((cfg->>'dims')::int, d) then
    insert into notices(user_id, kind, body, link)
      select id, 'health', left(format('취향 지도 cooc_v1 차원 불일치(공간 %s, 설정 %s)', d, cfg->>'dims'), 300), 'admin.html' from profiles where is_admin;
    return jsonb_build_object('error', 'dims', 'space', d, 'config', cfg->>'dims');
  end if;
  ms := greatest(2, coalesce((cfg->>'min_support')::int, 5));

  insert into model_run(kind, space, params)
    values ('build', 'cooc_v1', jsonb_build_object('v', 1, 'dims', d, 'min_support', ms, 'method', 'ppmi vs top-d anchors, l2'))
    returning id into rid;

  begin
    drop table if exists _tc_cu; drop table if exists _tc_pc; drop table if exists _tc_anc; drop table if exists _tc_w;
    -- 한 사람이 고른 배우(중복 없이). 사람 단독 표만
    create temp table _tc_cu on commit drop as
      select distinct v.user_id, c.person_id
        from mart.votes_human v
        join profiles p on p.id = v.user_id
        join profile_private pp on pp.user_id = v.user_id and pp.stats_at is not null
        join candidates c on c.id = v.candidate_id
        join people pe on pe.id = c.person_id
       where p.test_tag is null and coalesce(v.weight, 1) > 0
         and pe.merged_into is null and not coalesce(pe.blocked, false);
    analyze _tc_cu;
    select count(distinct user_id) into nu from _tc_cu;
    create temp table _tc_pc on commit drop as
      select person_id, count(*)::float8 n from _tc_cu group by person_id having count(*) >= ms;
    create temp table _tc_anc on commit drop as
      select person_id, (row_number() over (order by n desc, person_id))::int as j from _tc_pc order by n desc, person_id limit d;
    analyze _tc_pc;
    select count(*) into n_anc from _tc_anc;
    -- PPMI: ln(P(a,j) / (P(a) P(j))), 0 아래는 0
    create temp table _tc_w on commit drop as
      select a.person_id pa, x.j, greatest(0, ln((count(*)::float8 * nu) / (pa_.n * pj.n))) val
        from _tc_cu a
        join _tc_cu b on b.user_id = a.user_id and b.person_id <> a.person_id
        join _tc_anc x on x.person_id = b.person_id
        join _tc_pc pa_ on pa_.person_id = a.person_id
        join _tc_pc pj on pj.person_id = b.person_id
       group by a.person_id, x.j, pa_.n, pj.n;

    with nz as (
      select pa, sqrt(sum(val * val)) nrm from _tc_w group by pa having sum(val * val) > 0
    ), vecs as (
      select nz.pa, array_agg(coalesce(w.val / nz.nrm, 0) order by g.j)::real[] arr
        from nz
        cross join generate_series(1, d) g(j)
        left join _tc_w w on w.pa = nz.pa and w.j = g.j
       group by nz.pa
    )
    insert into entity_vec(entity, entity_id, space, vec, n_support, run_id, built_at, hidden)
      select 'actor', vecs.pa::text, 'cooc_v1', vecs.arr::vector, pc.n::int, rid, now(), false
        from vecs join _tc_pc pc on pc.person_id = vecs.pa
    on conflict (entity, entity_id, space) do update
      set vec = excluded.vec, n_support = excluded.n_support, run_id = excluded.run_id, built_at = excluded.built_at, hidden = false
      where not entity_vec.hidden or (entity_vec.run_id is not null and entity_vec.n_support = 0);
    get diagnostics n_put = row_count;

    -- 근거가 사라진 줄은 숨김(이 함수가 쓴 줄만)
    update entity_vec set hidden = true, n_support = 0
     where space = 'cooc_v1' and run_id is not null and run_id <> rid and not hidden;
    get diagnostics n_stale = row_count;

    update model_run set n_rows = n_put, built_at = clock_timestamp(), ok = true,
           metrics = jsonb_build_object('users', nu, 'anchors', n_anc, 'actors', n_put, 'stale_hidden', n_stale)
     where id = rid;
    return jsonb_build_object('run', rid, 'users', nu, 'anchors', n_anc, 'actors', n_put, 'stale_hidden', n_stale);
  exception when others then
    get stacked diagnostics err = message_text;
    update model_run set built_at = clock_timestamp(), ok = false, note = left(err, 500) where id = rid;
    insert into notices(user_id, kind, body, link)
      select id, 'health', left(format('취향 지도 계산 실패(model_run %s): %s', rid, err), 300), 'admin.html' from profiles where is_admin;
    return jsonb_build_object('error', left(err, 200), 'run', rid);
  end;
end;
$function$;
revoke execute on function public.taste_cooc_build() from public, anon, authenticated;
comment on function public.taste_cooc_build() is '함께 고른 배우 벡터 cooc_v1(#33 9단계). 스위치 taste_adv, service role만, VOLATILE 유지';

create or replace function public.taste_community_build()
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $function$
declare cfg jsonb; k int; nu int; rid bigint; it int := 0; moved int; n_put int := 0; n_out int := 0; m jsonb; err text;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select c.v into cfg from app_config c where c.k = 'taste_adv';
  if not coalesce((cfg->>'on')::boolean, false) then return jsonb_build_object('off', true); end if;
  if not pg_try_advisory_xact_lock(hashtext('taste_community_build')) then return jsonb_build_object('busy', true); end if;

  insert into model_run(kind, space, params)
    values ('build', 'community_v1', jsonb_build_object('v', 1, 'method', 'kmeans', 'features', 'wc ld mp ga orig star',
            'k_max', coalesce((cfg->>'k')::int, 24), 'min_per_cluster_avg', 50, 'consent', 'profile_private.stats_at'))
    returning id into rid;

  begin
    drop table if exists _tm_u; drop table if exists _tm_c;
    create temp table _tm_u on commit drop as
      select t.user_id,
             array[
               case when coalesce(t.wc_n, 0) > 0 then greatest(-1, least(1, coalesce(t.wc, 0))) else 0 end,
               case when coalesce(t.ld_n, 0) > 0 then greatest(-1, least(1, coalesce(t.ld, 0))) else 0 end,
               case when coalesce(t.mp_n, 0) > 0 then greatest(-1, least(1, coalesce(t.mp, 0))) else 0 end,
               case when coalesce(t.ga_n, 0) > 0 then greatest(-1, least(1, coalesce(t.ga, 0))) else 0 end,
               case when coalesce(t.orig_n, 0) > 0 then greatest(-1, least(1, coalesce(t.orig, 0))) else 0 end,
               case when coalesce(t.star_n, 0) > 0 then greatest(-1, least(1, coalesce(t.star, 0))) else 0 end
             ]::float8[] x,
             null::int c, null::int c2, null::float8 dd
        from user_taste t
        join profiles p on p.id = t.user_id
        join profile_private pp on pp.user_id = t.user_id
       where p.test_tag is null and coalesce(p.member_kind, '') <> 'agent' and pp.stats_at is not null
         and coalesce(t.wc_n, 0) + coalesce(t.ld_n, 0) + coalesce(t.mp_n, 0) + coalesce(t.ga_n, 0) > 0;
    analyze _tm_u;
    select count(*) into nu from _tm_u;
    k := least(greatest(coalesce((cfg->>'k')::int, 24), 2), 60, nu / 50);

    if k >= 2 then
      -- 시작 중심: user_id 해시 순으로 k명(같은 데이터면 같은 결과)
      create temp table _tm_c on commit drop as
        select (row_number() over (order by md5(user_id::text || 'cv_comm'), user_id))::int c, x
          from _tm_u order by md5(user_id::text || 'cv_comm'), user_id limit k;
      loop
        it := it + 1;
        update _tm_u u set c2 = s.c, dd = s.dd
          from (
            select u2.user_id,
                   (select cc.c from _tm_c cc order by (select sum((a - b) ^ 2) from unnest(u2.x, cc.x) z(a, b)), cc.c limit 1) c,
                   (select min((select sum((a - b) ^ 2) from unnest(u2.x, cc.x) z(a, b))) from _tm_c cc) dd
              from _tm_u u2) s
         where s.user_id = u.user_id;
        select count(*) into moved from _tm_u where c is distinct from c2;
        update _tm_u set c = c2;
        -- 빈 공동체는 중심을 그대로 둠
        update _tm_c cc set x = s.x
          from (select s0.c, array_agg(s0.m order by s0.i) x
                  from (select u.c, g.i, avg(u.x[g.i]) m from _tm_u u cross join generate_series(1, 6) g(i) group by u.c, g.i) s0
                 group by s0.c) s
         where s.c = cc.c;
        exit when moved = 0 or it >= 30;
      end loop;

      insert into taste_community(user_id, community, dist, run_id, built_at)
        select user_id, c, sqrt(dd)::real, rid, now() from _tm_u
      on conflict (user_id) do update set community = excluded.community, dist = excluded.dist, run_id = excluded.run_id, built_at = excluded.built_at;
      get diagnostics n_put = row_count;

      select jsonb_build_object('users', nu, 'k', k, 'iters', it, 'converged', moved = 0,
               'sizes', (select jsonb_object_agg(c, n) from (select c, count(*) n from _tm_u group by c) z),
               -- 중심값은 min_cell명 이상인 공동체만(작은 공동체의 중심은 한 사람의 취향 값과 같아질 수 있음)
               'centers', (select jsonb_object_agg(cc.c, to_jsonb(cc.x)) from _tm_c cc
                            where (select count(*) from _tm_u u where u.c = cc.c) >= coalesce((cfg->>'min_cell')::int, 50)))
        into m;
    else
      m := jsonb_build_object('users', nu, 'k', k, 'skipped', 'too_few_users');
    end if;

    -- 이번 계산에 들지 않은 유저는 값을 비움(삭제 대신)
    update taste_community set community = -1, dist = null, run_id = rid, built_at = now()
     where run_id is distinct from rid and community <> -1;
    get diagnostics n_out = row_count;

    m := m || jsonb_build_object('written', n_put, 'cleared', n_out);
    update model_run set n_rows = n_put, built_at = clock_timestamp(), ok = true, metrics = m where id = rid;
    return m || jsonb_build_object('run', rid);
  exception when others then
    get stacked diagnostics err = message_text;
    update model_run set built_at = clock_timestamp(), ok = false, note = left(err, 500) where id = rid;
    insert into notices(user_id, kind, body, link)
      select id, 'health', left(format('취향 지도 계산 실패(model_run %s): %s', rid, err), 300), 'admin.html' from profiles where is_admin;
    return jsonb_build_object('error', left(err, 200), 'run', rid);
  end;
end;
$function$;
revoke execute on function public.taste_community_build() from public, anon, authenticated;
comment on function public.taste_community_build() is '취향 공동체 k-means(#33 9단계). 통계 동의 실제 유저만, 스위치 taste_adv, service role만, VOLATILE 유지. 결과는 서버 전용(T3)';

-- 372의 빈 뷰를 실제 집계로(앞 다섯 열 이름과 타입은 그대로, 323 규칙에 따라 일관성 가중 칸 votes_w를 맨 뒤에)
create or replace view mart.taste_community_pref as
select tc.community, v.role_id, v.candidate_id, sum(v.weight)::bigint votes, count(distinct v.user_id)::bigint users,
       round(sum(v.weight * v.rel_w), 2)::numeric votes_w
  from public.taste_community tc
  join public.profile_private pp on pp.user_id = tc.user_id and pp.stats_at is not null
  join public.profiles p on p.id = tc.user_id and p.test_tag is null
  join mart.votes_human v on v.user_id = tc.user_id and coalesce(v.weight, 1) > 0
 where tc.community >= 0
 group by tc.community, v.role_id, v.candidate_id
having count(distinct v.user_id) >= coalesce((select (c.v->>'min_cell')::int from public.app_config c where c.k = 'taste_adv'), 50);
revoke all on mart.taste_community_pref from public, anon, authenticated;

update mart.catalog set measures = '표, 참여 인원, 일관성 가중 표(votes_w)', note = '9단계 공동체 계산(스위치 taste_adv, 실제 유저 1,000명 또는 표 3만 개)이 켜지면 채워짐. 통계 동의자만, 칸마다 50명 이상(min_cell)'
 where name = 'taste_community_pref';
