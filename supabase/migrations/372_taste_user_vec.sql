-- 372 취향 지도 7단계 뒤쪽(유저 벡터)과 10단계(데이터 상품 예약 등록), #33. 12/9 David 승인
-- 등급 C 기술(추천과 점수 영역의 서버 함수). 새 표 없음, 기존 표와 열은 바꾸지 않음, 행 삭제 없음
-- 1) taste_neighbors(p_entity 'user', p_id 유저 uuid): 유저 벡터는 entity_vec에 저장하지 않고 user_taste 4축(attr_v1과 같은 부호, W L M G = +1)을
--    그 자리에서 질의 벡터로 씀. 근거 수가 0인 축은 0, 네 축 모두 0이면 빈 결과.
--    저장하지 않으므로 계정 삭제 때 user_taste와 함께 사라지고 따로 지울 것이 없음(개인정보처리방침의 연쇄 삭제와 같음)
--    p_target 'user'는 막음(유저끼리 가까운 사람 찾기는 하지 않음). 스위치 taste_vec(지금 꺼짐)이 켜져야 결과가 나옴, service role만
--    해자(12/11): p_entity user 결과(가까운 배우, 배역과 거리)는 서버 안 추천에만 씀. MCP 도구나 화면 RPC로 그대로 내보내지 않음.
--    내보내려면 데이터 등급(T1, T3)을 먼저 정하고 리뷰를 거칠 것
--    user_taste는 표가 들어오면 dirty_at만 찍히고 계산은 읽을 때 하므로, 부르는 쪽(밤 작업 등)이 필요하면 먼저 taste_recompute를 부를 것
-- 2) mart.attr_coverage: 속성(attr_def)마다 라벨 붙은 대상 수, 출처별 수(llm, human, derived), 검수 맞다/틀리다와 정확도. 유저 속성은 넣지 않음
-- 3) mart.taste_community_pref: 취향 공동체별 선호(9단계 공동체 계산이 켜질 때 채움). 지금은 열만 있는 빈 뷰로 catalog에 예약 등록
-- 되돌리기: down/372_taste_user_vec.down.sql (taste_neighbors를 328 정의로, 뷰 두 개와 catalog 두 줄 제거)

create or replace function public.taste_neighbors(p_entity text, p_id text, p_k integer default 10, p_space text default 'attr_v1'::text, p_target text default null::text)
returns table(entity text, entity_id text, dist double precision, n_support integer)
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare q vector; u record;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  if not coalesce((select (c.v->>'on')::boolean from app_config c where c.k = 'taste_vec'), false) then return; end if;
  if p_target = 'user' then return; end if;
  if p_entity = 'user' then
    -- 유저 벡터는 attr_v1 공간에서만, user_taste에서 바로 만듦(저장하지 않음)
    if p_space is distinct from 'attr_v1' or p_id is null or not pg_input_is_valid(p_id, 'uuid') then return; end if;
    select t.* into u from user_taste t where t.user_id = p_id::uuid;
    if not found then return; end if;
    if abs(case when coalesce(u.wc_n, 0) > 0 then coalesce(u.wc, 0) else 0 end)
     + abs(case when coalesce(u.ld_n, 0) > 0 then coalesce(u.ld, 0) else 0 end)
     + abs(case when coalesce(u.mp_n, 0) > 0 then coalesce(u.mp, 0) else 0 end)
     + abs(case when coalesce(u.ga_n, 0) > 0 then coalesce(u.ga, 0) else 0 end) = 0 then return; end if;
    q := array[
      case when coalesce(u.wc_n, 0) > 0 then greatest(-1, least(1, coalesce(u.wc, 0))) else 0 end,
      case when coalesce(u.ld_n, 0) > 0 then greatest(-1, least(1, coalesce(u.ld, 0))) else 0 end,
      case when coalesce(u.mp_n, 0) > 0 then greatest(-1, least(1, coalesce(u.mp, 0))) else 0 end,
      case when coalesce(u.ga_n, 0) > 0 then greatest(-1, least(1, coalesce(u.ga, 0))) else 0 end]::real[]::vector;
  else
    select e.vec into q from entity_vec e where e.entity = p_entity and e.entity_id = p_id and e.space = p_space and not e.hidden;
  end if;
  if q is null then return; end if;
  perform set_config('hnsw.ef_search', greatest(40, least(coalesce(p_k, 10), 100) * 10)::text, true);
  if p_space = 'attr_v1' then
    return query
      select e.entity, e.entity_id, (e.vec::vector(4) <=> q::vector(4))::double precision, e.n_support
        from entity_vec e
       where e.space = 'attr_v1' and not e.hidden
         and e.entity <> 'user'
         and not (e.entity = p_entity and e.entity_id = p_id)
         and (p_target is null or e.entity = p_target)
       order by e.vec::vector(4) <=> q::vector(4)
       limit greatest(1, least(coalesce(p_k, 10), 100));
  else
    return query
      select e.entity, e.entity_id, (e.vec <=> q)::double precision, e.n_support
        from entity_vec e
       where e.space = p_space and not e.hidden
         and e.entity <> 'user'
         and not (e.entity = p_entity and e.entity_id = p_id)
         and (p_target is null or e.entity = p_target)
       order by e.vec <=> q
       limit greatest(1, least(coalesce(p_k, 10), 100));
  end if;
end $function$;
revoke execute on function public.taste_neighbors(text, text, integer, text, text) from public, anon, authenticated;
comment on function public.taste_neighbors(text, text, integer, text, text) is '취향 지도 근접 검색(#33 7단계). p_entity user는 user_taste 4축을 그 자리에서 씀(저장 안 함), 유저끼리 찾기 금지. user 결과는 서버 안 추천 전용, MCP와 화면 RPC로 그대로 내보내지 않음(해자). 스위치 taste_vec, service role만';

create or replace view mart.attr_coverage as
select d.entity, d.key, d.name, d.grp, d.kind, d.ver,
  count(distinct a.entity_id) filter (where a.attr_id is not null and not a.hidden) entities,
  count(*) filter (where a.src = 'llm' and not a.hidden) by_llm,
  count(*) filter (where a.src = 'human' and not a.hidden) by_human,
  count(*) filter (where a.src = 'derived' and not a.hidden) by_derived,
  count(*) filter (where a.src = 'user' and not a.hidden) by_user,
  count(*) filter (where a.review = 'ok' and not a.hidden) review_ok,
  count(*) filter (where a.review = 'wrong' and not a.hidden) review_wrong,
  case when count(*) filter (where a.review in ('ok', 'wrong') and not a.hidden) > 0
    then round((count(*) filter (where a.review = 'ok' and not a.hidden))::numeric
             / (count(*) filter (where a.review in ('ok', 'wrong') and not a.hidden)), 3) end accuracy,
  max(a.labeled_at) filter (where not a.hidden) last_labeled
from public.attr_def d
left join public.entity_attr a on a.attr_id = d.id
where d.active and d.entity <> 'user'
group by d.id, d.entity, d.key, d.name, d.grp, d.kind, d.ver;

create or replace view mart.taste_community_pref as
select null::int community, null::bigint role_id, null::bigint candidate_id, null::bigint votes, null::bigint users
where false;

revoke all on mart.attr_coverage, mart.taste_community_pref from public, anon, authenticated;

insert into mart.catalog(name, title, grain, measures, k_col, note) values
 ('attr_coverage', '속성 라벨 적용률과 정확도', '속성(배역, 배우, 작품)', '라벨 붙은 대상 수, 출처별 수(llm, human, derived, user), 검수 맞다/틀리다, 정확도', null,
  '취향 지도(#33). 개인 데이터 없음. 적용률 분모(속성마다 대상 수)는 3단계 일괄 라벨링 대상 목록과 함께 넣을 것'),
 ('taste_community_pref', '취향 공동체별 선호(예약)', '공동체 x 배역 x 후보', '표, 참여 인원', 'users',
  '예약: 9단계 공동체 계산(실제 유저 1,000명 또는 표 3만 개)이 켜질 때 채움. 지금은 빈 뷰. 통계 동의자만, k 50 이상')
on conflict (name) do nothing;
