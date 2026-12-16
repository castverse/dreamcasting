-- 337 추천 점수 함수(#32 4단계 앞부분, #33 7단계 연결). 12/9 David 승인
-- 등급 C 기술(추천과 점수 로직). 새 함수 1개 + health_check에 model_run 실패 확인 한 단락. 표와 열은 바꾸지 않음
-- taste_rec_cands(p_uid, p_role, p_k): 한 배역의 후보(in_set)를 유저 취향으로 점수 매겨 순위를 돌려줌
--   축 유사도: 유저 4축(user_taste) vs 배우 4축(entity_vec attr_v1이 있으면 그것, 없으면 필모 배역 유형 3편 이상 평균. 328과 같은 부호 W L M G = +1)
--   배역 어울림: 배우 4축 vs 배역 4축(entity_vec attr_v1 배역, 없으면 roles.rtype 부호)
--   원작파: 유저 orig x 배역 분석 카드 orig_gap(가까움 1, 보통 0, 새 해석 -1)
--   스타파: 유저 star x 배우 인기 단계(_taste_pop_cut p80 이상 1, p50 이하 -1)
--   권역: 유저 regions[배우 권역] (0~1), 최애 배우 가산, 인기(그 배역 후보 안 백분위 -1~1)
--   가중치는 app_config taste_rec.w로 코드 변경 없이 조정. 근거가 없는 칸은 0(점수에서 빠짐)
--   p_k가 5 이상이고 후보가 p_k보다 많으면 마지막 자리는 "의외의 한 명": 상위 p_k-1 밖에서 유저 축과 가장 먼 배우(축 근거가 있고 축 유사도 0.3 미만, 배역 어울림이 음수가 아닐 때만), surprise true
--   인기 백분위는 pop이 있는 후보끼리만(없는 후보는 0)
--   돌려주는 parts는 짝꿍 설명 재료(내부 점수라 화면에 숫자로 보여 주지 않음)
-- 안전장치: 스위치 app_config taste_rec(새로 만듦, 꺼짐)이 켜져야 결과를 냄. service role과 서버 직접 접속만. 쓰기는 _taste_pop_cut의 taste_stat pop_cut 캐시 한 줄 갱신뿐
-- 적용과 되돌리기 직전: health_check 서버 정의를 다시 읽어 이 파일의 본문(model_run 단락 제외)과 같은지 확인, 다르면 서버 정의에 그 단락만 끼워 넣음
-- 아직 하지 않은 것(다음 단계): buddy 선계산과 탐색 큐레이션에 연결, 추천 노출 계측(#32 5단계)
-- 되돌리기: down/337_taste_rec_score.down.sql

insert into public.app_config(k, v) values ('taste_rec', jsonb_build_object('on', false,
  'w', jsonb_build_object('axis', 0.35, 'fit', 0.2, 'orig', 0.15, 'star', 0.1, 'region', 0.08, 'fav', 0.3, 'pop', 0.12)))
on conflict (k) do nothing;

create or replace function public.taste_rec_cands(p_uid uuid, p_role bigint, p_k integer default 5)
returns table(candidate_id bigint, person_id bigint, rnk integer, score real, surprise boolean, parts jsonb)
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  cfg jsonb;
  w jsonb;
  u record;
  uv real[];
  un real;
  rv real[];
  pc jsonb; p50 real; p80 real;
  k int := greatest(1, least(coalesce(p_k, 5), 20));
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  select c.v into cfg from app_config c where c.k = 'taste_rec';
  if not coalesce((cfg->>'on')::boolean, false) or p_role is null then return; end if;
  w := coalesce(cfg->'w', '{}'::jsonb);

  select t.* into u from user_taste t where t.user_id = p_uid;
  uv := array[coalesce(u.wc, 0), coalesce(u.ld, 0), coalesce(u.mp, 0), coalesce(u.ga, 0)]::real[];
  un := sqrt(uv[1]^2 + uv[2]^2 + uv[3]^2 + uv[4]^2);

  -- 배역 4축: 벡터가 있으면 그것, 없으면 rtype 부호
  select e.vec::real[] into rv from entity_vec e
   where e.entity = 'role' and e.entity_id = p_role::text and e.space = 'attr_v1' and not e.hidden;
  if rv is null then
    select array[
      case substr(r.rtype, 1, 1) when 'W' then 1 when 'C' then -1 else 0 end,
      case substr(r.rtype, 2, 1) when 'L' then 1 when 'D' then -1 else 0 end,
      case substr(r.rtype, 3, 1) when 'M' then 1 when 'P' then -1 else 0 end,
      case substr(r.rtype, 4, 1) when 'G' then 1 when 'A' then -1 else 0 end]::real[]
      into rv from roles r where r.id = p_role and r.rtype ~ '^[WC][LD][MP][GA]$';
  end if;

  pc := public._taste_pop_cut(); p50 := (pc->>'p50')::real; p80 := (pc->>'p80')::real;

  return query
  with c as (
    select c.id cid, c.person_id pid, p.pop, public._taste_region(p.region) reg
      from candidates c
      join people p on p.id = c.person_id
     where c.role_id = p_role and coalesce(c.in_set, true)
       and p.merged_into is null and not coalesce(p.blocked, false) and p.died is null
  ), av as (
    -- 배우 4축: 벡터 먼저, 없으면 필모 배역 유형 3편 이상 평균
    select c.cid,
      coalesce((select e.vec::real[] from entity_vec e
                 where e.entity = 'actor' and e.entity_id = c.pid::text and e.space = 'attr_v1' and not e.hidden),
               (select array[
                  avg(case substr(f.code, 1, 1) when 'W' then 1 else -1 end),
                  avg(case substr(f.code, 2, 1) when 'L' then 1 else -1 end),
                  avg(case substr(f.code, 3, 1) when 'M' then 1 else -1 end),
                  avg(case substr(f.code, 4, 1) when 'G' then 1 else -1 end)]::real[]
                  from film_type f where f.person_id = c.pid and f.code ~ '^[WC][LD][MP][GA]$'
                 having count(*) >= 3)) a
      from c
  ), og as (
    select (x->>'id')::bigint cid,
      (case x->>'orig_gap' when '가까움' then 1 when '보통' then 0 when '새 해석' then -1 end)::real g
      from role_card rc, jsonb_array_elements(coalesce(rc.card->'cands', '[]'::jsonb)) x
     where rc.role_id = p_role and (x->>'id') ~ '^\d+$'
  ), s0 as (
    select c.cid, c.pid,
      -- 축 유사도(코사인, 근거 없으면 null)
      case when av.a is null or un = 0 then null else
        (uv[1] * av.a[1] + uv[2] * av.a[2] + uv[3] * av.a[3] + uv[4] * av.a[4])
        / nullif(un * sqrt(av.a[1]^2 + av.a[2]^2 + av.a[3]^2 + av.a[4]^2), 0) end axis,
      case when av.a is null or rv is null then null else
        (rv[1] * av.a[1] + rv[2] * av.a[2] + rv[3] * av.a[3] + rv[4] * av.a[4])
        / nullif(sqrt(rv[1]^2 + rv[2]^2 + rv[3]^2 + rv[4]^2) * sqrt(av.a[1]^2 + av.a[2]^2 + av.a[3]^2 + av.a[4]^2), 0) end fit,
      case when u.orig is null or og.g is null then null else u.orig * og.g end orig,
      case when u.star is null or c.pop is null or p50 is null then null
        else u.star * (case when c.pop >= p80 then 1 when c.pop <= p50 then -1 else 0 end) end star,
      case when c.reg is null or u.regions is null or u.regions = '{}'::jsonb then null
        else coalesce((u.regions->>c.reg)::real, 0) end region,
      case when c.pid = any(coalesce(u.fav_people, '{}'::bigint[])) then 1 else 0 end fav,
      case when c.pop is null or count(c.pop) over () <= 1 then 0
        else (percent_rank() over (partition by c.pop is null order by c.pop) * 2 - 1) end pop
      from c
      join av on av.cid = c.cid
      left join og on og.cid = c.cid
  ), s1 as (
    select s0.*,
      (coalesce((w->>'axis')::real, 0.35) * coalesce(s0.axis, 0)
       + coalesce((w->>'fit')::real, 0.2) * coalesce(s0.fit, 0)
       + coalesce((w->>'orig')::real, 0.15) * coalesce(s0.orig, 0)
       + coalesce((w->>'star')::real, 0.1) * coalesce(s0.star, 0)
       + coalesce((w->>'region')::real, 0.08) * coalesce(s0.region, 0)
       + coalesce((w->>'fav')::real, 0.3) * s0.fav
       + coalesce((w->>'pop')::real, 0.12) * s0.pop)::real sc
      from s0
  ), r1 as (
    select s1.*, row_number() over (order by s1.sc desc, s1.pop desc, s1.cid) rn, count(*) over () tot from s1
  ), sp as (
    -- 의외의 한 명: 상위 k-1 밖, 축 근거가 있는 배우 중 유저 축과 가장 먼 사람
    select r1.cid from r1
     where k >= 5 and r1.tot > k and r1.rn >= k and r1.axis is not null and r1.axis < 0.3 and coalesce(r1.fit, 0) >= 0
     order by r1.axis asc, r1.sc desc, r1.cid limit 1
  ), pick as (
    select r1.*, false sur from r1 where r1.rn <= (case when exists (select 1 from sp) then k - 1 else k end)
    union all
    select r1.*, true from r1 join sp on sp.cid = r1.cid
  )
  select pick.cid, pick.pid,
    (row_number() over (order by pick.sur, pick.sc desc, pick.pop desc, pick.cid))::int,
    round(pick.sc::numeric, 4)::real, pick.sur,
    jsonb_strip_nulls(jsonb_build_object(
      'axis', round(pick.axis::numeric, 3), 'fit', round(pick.fit::numeric, 3), 'orig', round(pick.orig::numeric, 3),
      'star', round(pick.star::numeric, 3), 'region', round(pick.region::numeric, 3), 'fav', nullif(pick.fav, 0),
      'pop', round(pick.pop::numeric, 3)))
    from pick
   order by pick.sur, pick.sc desc, pick.pop desc, pick.cid;
end;
$function$;
revoke execute on function public.taste_rec_cands(uuid, bigint, integer) from public, anon, authenticated;
comment on function public.taste_rec_cands(uuid, bigint, integer) is '추천 점수(#32 4단계): 배역 후보를 유저 취향으로 순위. 스위치 taste_rec, service role만. parts는 짝꿍 설명 재료(화면에 숫자 노출 금지). 데이터 등급 T1(본인 추천)';

-- health_check: 지난 하루 model_run 실패(taste_vec_build 등)도 실패로 잡음(#74 리뷰 남은 일). 나머지는 서버 정의 그대로
create or replace function public.health_check()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare f record; c text; calls text[] := array[]::text[]; bad jsonb := '[]'::jsonb; n int := 0; t0 timestamptz := now(); msg text; r record;
begin
  for f in select p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace
           where s.nspname = 'public' and p.prokind = 'f' and p.provolatile in ('s','i') and p.pronargs = p.pronargdefaults
             and p.prorettype <> 'trigger'::regtype and p.proname not like 'health%' and p.proname not like 'pg\_%' and p.proname not like '\_%'
             and (select count(*) from pg_proc q where q.proname = p.proname and q.pronamespace = p.pronamespace) = 1 loop
    calls := calls || (quote_ident(f.proname) || '()');
  end loop;
  calls := calls || array['pm_feed(30)', 'talk_feed(20)', 'news_feed(20)', 'work_search(''듄'')', 'fl_market(null,50)', 'vs_pair()'];
  foreach c in array calls loop
    begin
      execute 'select 1 from (select ' || c || ') x limit 1';
      n := n + 1;
    exception when others then
      continue when sqlerrm ~ '로그인|운영자|권한';
      insert into health_log(fn, err) values (c, left(sqlerrm, 500));
      bad := bad || jsonb_build_object('fn', c, 'err', left(sqlerrm, 200));
    end;
  end loop;
  for r in select j.jobname, max(d.return_message) m, count(*) k from cron.job_run_details d join cron.job j on j.jobid = d.jobid
           where d.status = 'failed' and d.start_time > now() - interval '1 day' group by j.jobname loop
    insert into health_log(fn, err) values ('cron:' || r.jobname, left(r.k || '회 실패. ' || coalesce(r.m, ''), 500));
    bad := bad || jsonb_build_object('fn', 'cron:' || r.jobname, 'err', left(r.k || '회 실패. ' || coalesce(r.m, ''), 200));
  end loop;
  -- 모델 밤 작업(model_run) 실패: 함수 안에서 오류를 잡아 기록하므로 cron 실패로는 보이지 않음
  for r in select m.kind, m.space, max(m.note) m, count(*) k from model_run m
           where m.ok = false and m.built_at > now() - interval '1 day' group by m.kind, m.space loop
    insert into health_log(fn, err) values ('model:' || r.kind || ':' || r.space, left(r.k || '회 실패. ' || coalesce(r.m, ''), 500));
    bad := bad || jsonb_build_object('fn', 'model:' || r.kind || ':' || r.space, 'err', left(r.k || '회 실패. ' || coalesce(r.m, ''), 200));
  end loop;
  if jsonb_array_length(bad) > 0 and not exists (select 1 from notices where kind = 'health' and created_at > now() - interval '20 hours') then
    msg := '서버 점검에서 ' || jsonb_array_length(bad) || '건 실패: ' || (select string_agg(x->>'fn', ', ') from jsonb_array_elements(bad) x);
    insert into notices(user_id, kind, body, link) select id, 'health', left(msg, 300), 'admin.html' from profiles where is_admin;
  end if;
  return jsonb_build_object('ok', n, 'bad', bad, 'ms', round(extract(epoch from now() - t0) * 1000));
end $function$;
