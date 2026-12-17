-- 348 추천 노출 계측과 주간 검증(#32 5단계). 12/9 David 승인
-- 등급 C 기술(새 표 1개, 추천과 점수 검증). 기존 표와 열은 바꾸지 않음
-- 1) rec_exposure: 추천을 만들거나 보여 줄 때마다 순위, 점수, 입구를 남김. service role 전용, 데이터 등급 T3(심층 선호라 mart 전용, 유저와 AI에 주지 않음)
--    entry 규칙: 화면에 실제로 보여 준 추천은 'shown:<입구>'(예 shown:deck, shown:explore), 화면에 안 보인 선계산은 'prefetch:<입구>'(예 prefetch:buddy).
--    노출과 클릭 분석에는 shown:만 씀(선계산이 노출로 부풀지 않게)
--    보관: 1년(rec_exposure_purge). 스위치를 켜기 전에 개인정보처리방침 자동 수집 항목에 이 기록과 보관 기간이 들어가는지 David 확인(C 사업)
-- 2) taste_rec_log(uid, role, k, entry): taste_rec_cands 결과를 그대로 돌려주면서 rec_exposure에 남김
-- 3) taste_rec_eval(min_votes, lim): 마지막 표 가리고 맞히기. cron 전용(PostgREST로 부르지 않음, 한 번에 taste_rec_cands를 유저 수만큼 부름)
--    실제 유저(테스트 계정, AI 회원, 손님 제외)마다 AI 도움 없이 낸(ai_seen 아님) 가장 최근 표 하나를 가리고
--    그 배역에서 taste_rec_cands 상위 k에 고른 후보가 있는지 vs 인기순 상위 k에 있는지 비교. 결과는 model_run(kind eval)
--    인기순: 가린 표보다 먼저 들어온 다른 실제 유저 표의 득표, 같으면 people.pop
--    표본: 최근 활동 순으로 lim명(주간 숫자를 비교할 수 있게). metrics에 eligible, sampled
--    판단 기준(설계 문서): 실제 유저 100명, 사람 단독 표 1,000개 이상이면 metrics.ready true. 그 전 숫자는 참고용
--    한계: user_taste가 가린 표도 이미 반영한 상태라 추천 쪽이 약간 유리함(params.leak). 기준에 닿으면 가린 표를 뺀 취향으로 다시 계산할 것
--    주의: VOLATILE을 유지할 것(STABLE이면 health_check가 인자 없는 함수로 자동 호출함)
-- 안전장치: 스위치 app_config taste_rec_eval(새로 만듦, 꺼짐)이 켜져야 기록과 검증이 돌아감. taste_rec 스위치가 꺼져 있으면 검증은 {off:true, reason:taste_rec}
--   cron은 만들지 않음. 켤 때 등록 예: select cron.schedule('dc-rec-eval', '53 19 * * 1', 'select public.taste_rec_eval()');
--   보관 정리 예: select cron.schedule('dc-rec-exp-purge', '57 19 * * *', 'select public.rec_exposure_purge()');
-- 되돌리기: down/348_taste_rec_eval.down.sql

insert into public.app_config(k, v) values ('taste_rec_eval', jsonb_build_object('on', false, 'k', 5, 'keep_days', 365))
on conflict (k) do nothing;

create table if not exists public.rec_exposure (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  role_id bigint not null,
  candidate_id bigint not null,
  person_id bigint,
  rnk integer not null,
  score real,
  surprise boolean not null default false,
  entry text not null default 'unknown',
  model text not null default 'taste_rec_v1',
  at timestamptz not null default now()
);
create index if not exists rec_exposure_user_role_at on public.rec_exposure(user_id, role_id, at desc);
create index if not exists rec_exposure_at on public.rec_exposure(at desc);
alter table public.rec_exposure enable row level security;
revoke all on public.rec_exposure from public, anon, authenticated;
revoke all on sequence public.rec_exposure_id_seq from public, anon, authenticated;
comment on table public.rec_exposure is '추천 노출 계측(#32 5단계). entry는 shown:<입구> 또는 prefetch:<입구>. service role 전용, 데이터 등급 T3, 보관 1년';

create or replace function public.taste_rec_log(p_uid uuid, p_role bigint, p_k integer default 5, p_entry text default 'unknown')
returns table(candidate_id bigint, person_id bigint, rnk integer, score real, surprise boolean, parts jsonb)
language plpgsql
security definer
set search_path to 'public'
as $function$
declare on_ boolean;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select coalesce((c.v->>'on')::boolean, false) into on_ from app_config c where c.k = 'taste_rec_eval';
  return query
  with t as (select * from public.taste_rec_cands(p_uid, p_role, p_k)),
  ins as (
    insert into rec_exposure(user_id, role_id, candidate_id, person_id, rnk, score, surprise, entry)
    select p_uid, p_role, t.candidate_id, t.person_id, t.rnk, t.score, t.surprise, left(coalesce(p_entry, 'unknown'), 40)
      from t where coalesce(on_, false) and p_uid is not null
    returning 1)
  select t.candidate_id, t.person_id, t.rnk, t.score, t.surprise, t.parts from t order by t.rnk;
end;
$function$;
revoke execute on function public.taste_rec_log(uuid, bigint, integer, text) from public, anon, authenticated;
comment on function public.taste_rec_log(uuid, bigint, integer, text) is '추천 점수 + 노출 기록(#32 5단계). entry는 shown:<입구> 또는 prefetch:<입구>. 스위치 taste_rec_eval이 켜져야 기록. service role만';

create or replace function public.rec_exposure_purge()
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare d int; n int;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select greatest(coalesce((c.v->>'keep_days')::int, 365), 30) into d from app_config c where c.k = 'taste_rec_eval';
  delete from rec_exposure where at < now() - make_interval(days => coalesce(d, 365));
  get diagnostics n = row_count;
  return n;
end;
$function$;
revoke execute on function public.rec_exposure_purge() from public, anon, authenticated;
comment on function public.rec_exposure_purge() is '추천 노출 기록 보관 기간(app_config taste_rec_eval.keep_days, 기본 365일, 최소 30일) 지난 줄 정리. cron 전용';

create or replace function public.taste_rec_eval(p_min_votes integer default 5, p_lim integer default 2000)
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $function$
declare
  on_ boolean; rec_on boolean; k int; t0 timestamptz := clock_timestamp();
  r record; n int := 0; hr int := 0; hp int := 0; skip int := 0; got int := 0;
  nu int; nv bigint; ne int; ns int; m jsonb; rid bigint; ids bigint[];
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select coalesce((c.v->>'on')::boolean, false), coalesce((c.v->>'k')::int, 5) into on_, k from app_config c where c.k = 'taste_rec_eval';
  if not coalesce(on_, false) then return jsonb_build_object('off', true); end if;
  select coalesce((c.v->>'on')::boolean, false) into rec_on from app_config c where c.k = 'taste_rec';
  if not coalesce(rec_on, false) then return jsonb_build_object('off', true, 'reason', 'taste_rec'); end if;
  k := greatest(1, least(k, 20));

  -- 실제 유저의 사람 단독 표: 테스트 계정(qa, anon 등 test_tag), AI 회원, AI 추천을 보고 낸 표 제외
  select count(distinct v.user_id), count(*) into nu, nv
    from votes v join profiles p on p.id = v.user_id
   where p.test_tag is null and coalesce(p.member_kind, '') <> 'agent' and coalesce(v.weight, 1) > 0 and not coalesce(v.ai_seen, false);

  insert into model_run(kind, space, params, started_at, ok, note)
  values ('eval', 'attr_v1', jsonb_build_object('task', 'taste_rec_holdout_last', 'k', k, 'min_votes', p_min_votes, 'lim', p_lim,
            'holdout', 'last human-only vote', 'baseline', 'earlier real votes then pop',
            'leak', 'user_taste includes the held-out vote'), t0, null, null)
  returning id into rid;

  begin
    select count(*) into ne from (
      select v.user_id from votes v join profiles p on p.id = v.user_id
       where p.test_tag is null and coalesce(p.member_kind, '') <> 'agent' and coalesce(v.weight, 1) > 0 and not coalesce(v.ai_seen, false)
       group by v.user_id having count(*) >= greatest(coalesce(p_min_votes, 5), 2)) e;

    for r in
      with u as (
        select v.user_id from votes v join profiles p on p.id = v.user_id
         where p.test_tag is null and coalesce(p.member_kind, '') <> 'agent' and coalesce(v.weight, 1) > 0 and not coalesce(v.ai_seen, false)
         group by v.user_id having count(*) >= greatest(coalesce(p_min_votes, 5), 2)
         order by max(v.created_at) desc, v.user_id
         limit greatest(coalesce(p_lim, 2000), 1)
      )
      select distinct on (v.user_id) v.user_id, v.role_id, v.candidate_id, v.created_at
        from votes v join u on u.user_id = v.user_id
       where coalesce(v.weight, 1) > 0 and not coalesce(v.ai_seen, false)
       order by v.user_id, v.created_at desc, v.role_id desc
    loop
      -- 맞힐 수 있는 후보가 k명 이하인 배역은 의미가 없어 건너뜀(추천, 인기순과 같은 거르기)
      if (select count(*) from candidates c join people p on p.id = c.person_id
           where c.role_id = r.role_id and coalesce(c.in_set, true)
             and p.merged_into is null and not coalesce(p.blocked, false) and p.died is null) <= k then
        skip := skip + 1; continue;
      end if;
      n := n + 1;
      select array_agg(t.candidate_id) into ids from public.taste_rec_cands(r.user_id, r.role_id, k) t;
      if ids is not null then got := got + 1; end if;
      if r.candidate_id = any(coalesce(ids, '{}'::bigint[])) then hr := hr + 1; end if;
      if exists (
        select 1 from (
          select c.id cid
            from candidates c join people p on p.id = c.person_id
            left join (votes o join profiles op on op.id = o.user_id and op.test_tag is null and coalesce(op.member_kind, '') <> 'agent')
              on o.candidate_id = c.id and o.role_id = r.role_id and o.user_id <> r.user_id and o.created_at < r.created_at
           where c.role_id = r.role_id and coalesce(c.in_set, true)
             and p.merged_into is null and not coalesce(p.blocked, false) and p.died is null
           group by c.id, p.pop
           order by coalesce(sum(o.weight), 0) desc, p.pop desc nulls last, c.id
           limit k) b
        where b.cid = r.candidate_id) then hp := hp + 1; end if;
    end loop;
    ns := n + skip;

    m := jsonb_build_object('n', n, 'eligible', ne, 'sampled', ns, 'skipped', skip, 'rec_nonempty', got, 'hit_rec', hr, 'hit_pop', hp,
           'rate_rec', case when n > 0 then round(hr::numeric / n, 3) end,
           'rate_pop', case when n > 0 then round(hp::numeric / n, 3) end,
           'real_users', nu, 'real_votes_human', nv, 'ready', (nu >= 100 and nv >= 1000), 'ms', round(extract(epoch from clock_timestamp() - t0) * 1000));
    -- 맞힐 배역이 있었는데 추천이 한 번도 나오지 않았으면 실패로 남겨 health_check가 잡게 함
    update model_run set metrics = m, n_rows = n, built_at = clock_timestamp(),
           ok = not (n > 0 and got = 0), note = case when n > 0 and got = 0 then 'taste_rec_cands returned no rows' end
     where id = rid;
    return m;
  exception when others then
    update model_run set built_at = clock_timestamp(), ok = false, note = left(sqlerrm, 500) where id = rid;
    return jsonb_build_object('error', left(sqlerrm, 200));
  end;
end;
$function$;
revoke execute on function public.taste_rec_eval(integer, integer) from public, anon, authenticated;
comment on function public.taste_rec_eval(integer, integer) is '추천 주간 검증(#32 5단계): 사람 단독 마지막 표 가리고 맞히기, 추천 상위 k vs 인기순. model_run kind eval. 스위치 taste_rec_eval과 taste_rec, cron 전용, VOLATILE 유지';
