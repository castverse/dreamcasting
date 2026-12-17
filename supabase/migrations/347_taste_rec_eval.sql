-- 347 추천 노출 계측과 주간 검증(#32 5단계). 12/9 David 승인
-- 등급 C 기술(새 표 1개, 추천과 점수 검증). 기존 표와 열은 바꾸지 않음
-- 1) rec_exposure: 추천을 보여 줄 때마다 순위, 점수, 입구를 남김(누가 어떤 후보를 몇 위로 봤는지). service role 전용, 데이터 등급 T3(심층 선호라 mart 전용, 유저와 AI에 주지 않음)
-- 2) taste_rec_log(uid, role, k, entry): taste_rec_cands 결과를 그대로 돌려주면서 rec_exposure에 남김. 짝꿍 선계산과 탐색 큐레이션은 이 함수를 부르면 계측이 붙음
-- 3) taste_rec_eval(min_votes, lim): 마지막 표 가리고 맞히기. 실제 유저(테스트 계정, AI 회원, 손님 제외)마다 가장 최근 표 하나를 골라
--    그 배역에서 taste_rec_cands 상위 k에 고른 후보가 있는지 vs 인기순 상위 k(그 유저 표를 뺀 득표, 같으면 people.pop)에 있는지 비교. 결과는 model_run(kind eval)
--    판단 기준(설계 문서): 실제 유저 100명, 표 1,000개 이상이면 metrics.ready true. 그 전 숫자는 참고용
--    한계: user_taste가 가린 표도 이미 반영한 상태라 추천 쪽이 약간 유리함(params.leak에 적음). 기준에 닿으면 가린 표를 빼고 다시 계산하는 방식으로 바꿀 것
-- 안전장치: 스위치 app_config taste_rec_eval(새로 만듦, 꺼짐)이 켜져야 기록과 검증이 돌아감. taste_rec 스위치가 꺼져 있으면 추천 자체가 빈 결과
--   cron은 만들지 않음. 켤 때 등록 예: select cron.schedule('dc-rec-eval', '53 19 * * 1', 'select public.taste_rec_eval()');
-- 되돌리기: down/347_taste_rec_eval.down.sql

insert into public.app_config(k, v) values ('taste_rec_eval', jsonb_build_object('on', false, 'k', 5))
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
comment on table public.rec_exposure is '추천 노출 계측(#32 5단계). service role 전용, 데이터 등급 T3';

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
comment on function public.taste_rec_log(uuid, bigint, integer, text) is '추천 점수 + 노출 기록(#32 5단계). 스위치 taste_rec_eval이 켜져야 기록. service role만';

create or replace function public.taste_rec_eval(p_min_votes integer default 5, p_lim integer default 2000)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  on_ boolean; k int; t0 timestamptz := clock_timestamp();
  r record; n int := 0; hr int := 0; hp int := 0; skip int := 0;
  nu int; nv bigint; m jsonb; rid bigint;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select coalesce((c.v->>'on')::boolean, false), coalesce((c.v->>'k')::int, 5) into on_, k from app_config c where c.k = 'taste_rec_eval';
  if not coalesce(on_, false) then return jsonb_build_object('off', true); end if;
  k := greatest(1, least(k, 20));

  -- 실제 유저: 테스트 계정(qa, anon 등 test_tag), AI 회원 제외
  select count(distinct v.user_id), count(*) into nu, nv
    from votes v join profiles p on p.id = v.user_id
   where p.test_tag is null and coalesce(p.member_kind, '') <> 'agent' and coalesce(v.weight, 1) > 0;

  insert into model_run(kind, space, params, started_at, ok, note)
  values ('eval', 'attr_v1', jsonb_build_object('task', 'taste_rec_holdout_last', 'k', k, 'min_votes', p_min_votes,
            'baseline', 'role_votes_then_pop', 'leak', 'user_taste includes the held-out vote'), t0, null, null)
  returning id into rid;

  begin
    for r in
      with u as (
        select v.user_id from votes v join profiles p on p.id = v.user_id
         where p.test_tag is null and coalesce(p.member_kind, '') <> 'agent' and coalesce(v.weight, 1) > 0
         group by v.user_id having count(*) >= greatest(coalesce(p_min_votes, 5), 2)
         limit greatest(coalesce(p_lim, 2000), 1)
      )
      select distinct on (v.user_id) v.user_id, v.role_id, v.candidate_id
        from votes v join u on u.user_id = v.user_id
       where coalesce(v.weight, 1) > 0
       order by v.user_id, v.created_at desc
    loop
      -- 후보가 k명 이하인 배역은 맞히기가 의미 없어 건너뜀
      if (select count(*) from candidates c where c.role_id = r.role_id and coalesce(c.in_set, true)) <= k then
        skip := skip + 1; continue;
      end if;
      n := n + 1;
      if exists (select 1 from public.taste_rec_cands(r.user_id, r.role_id, k) t where t.candidate_id = r.candidate_id) then hr := hr + 1; end if;
      if exists (
        select 1 from (
          select c.id cid
            from candidates c join people p on p.id = c.person_id
            left join votes o on o.candidate_id = c.id and o.role_id = r.role_id and o.user_id <> r.user_id
           where c.role_id = r.role_id and coalesce(c.in_set, true)
             and p.merged_into is null and not coalesce(p.blocked, false) and p.died is null
           group by c.id, p.pop
           order by coalesce(sum(o.weight), 0) desc, p.pop desc nulls last, c.id
           limit k) b
        where b.cid = r.candidate_id) then hp := hp + 1; end if;
    end loop;

    m := jsonb_build_object('n', n, 'skipped', skip, 'hit_rec', hr, 'hit_pop', hp,
           'rate_rec', case when n > 0 then round(hr::numeric / n, 3) end,
           'rate_pop', case when n > 0 then round(hp::numeric / n, 3) end,
           'real_users', nu, 'real_votes', nv, 'ready', (nu >= 100 and nv >= 1000), 'ms', round(extract(epoch from clock_timestamp() - t0) * 1000));
    update model_run set metrics = m, n_rows = n, built_at = clock_timestamp(), ok = true where id = rid;
    return m;
  exception when others then
    update model_run set built_at = clock_timestamp(), ok = false, note = left(sqlerrm, 500) where id = rid;
    return jsonb_build_object('error', left(sqlerrm, 200));
  end;
end;
$function$;
revoke execute on function public.taste_rec_eval(integer, integer) from public, anon, authenticated;
comment on function public.taste_rec_eval(integer, integer) is '추천 주간 검증(#32 5단계): 마지막 표 가리고 맞히기, 추천 상위 k vs 인기순. model_run kind eval. 스위치 taste_rec_eval, service role만';
