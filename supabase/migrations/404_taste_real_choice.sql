-- 404: 취향 점수도 실제 선택으로(12/22 David 승인). 첫 리포트(live_pref.js)와 같은 식.
-- 예전 _taste_vote_sig는 표마다 (배역 유형 + 고른 배우의 연기 결) / 2라, 누구를 골라도 배역 유형 쪽으로 기울었음.
-- 1) _taste_axes: 축마다 고른 배우에서 그 배역 후보들의 평균을 뺀 값. 갈 수 있었던 최대로 나누고, 우연일 수 있으면(z < 2.3, 견준 표 세 개 미만) 0 쪽으로 당김
-- 2) taste_recompute: 스위치 app_config taste_rel이 켜지면 1)을 씀. 첫 리포트에서 온 처음 입력(dna)은 옛 식이거나 그 표가 이미 계정에 있으면(6표 이상) 축에 넣지 않음(같은 표를 두 번 세지 않게). AI 앱에서 한 테스트(via가 dna가 아님)는 계정 표가 아니므로 그대로
-- 3) _owner_code: 켜지면 고른 배역들의 유형으로 대신 정하지 않음
insert into app_config(k, v) values ('taste_rel', '{"on": false}') on conflict (k) do nothing;

create or replace function public._taste_axes(p_uid uuid) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  with vv as (
    select v.role_id, v.candidate_id from votes v where v.user_id = p_uid
  ), cs as (
    select vv.role_id, c.id, c.person_id, (c.id = vv.candidate_id) pick, coalesce(p.pop, 0) pop
    from vv join candidates c on c.role_id = vv.role_id and (c.in_set or c.id = vv.candidate_id)
    left join people p on p.id = c.person_id
  ), pf as (
    select f.person_id,
      avg(case substr(f.code, 1, 1) when 'W' then 1 else -1 end)::float8 wc, avg(case substr(f.code, 2, 1) when 'L' then 1 else -1 end)::float8 ld,
      avg(case substr(f.code, 3, 1) when 'M' then 1 else -1 end)::float8 mp, avg(case substr(f.code, 4, 1) when 'G' then 1 else -1 end)::float8 ga
    from film_type f where f.code is not null and f.person_id in (select cs.person_id from cs) group by 1 having count(*) >= 3
  ), og as (
    select rc.role_id, (x->>'id') cid, (case x->>'orig_gap' when '가까움' then 1 when '보통' then 0 when '새 해석' then -1 end)::float8 g
    from role_card rc, jsonb_array_elements(case when jsonb_typeof(rc.card->'cands') = 'array' then rc.card->'cands' else '[]'::jsonb end) x
    where rc.role_id in (select role_id from vv)
  ), rk as (
    -- 인지도는 값 차이가 커서 그 배역 후보 안의 순서로(-1~1)
    select role_id, pick, case when count(*) over w < 2 then 0 else
      ((rank() over (partition by role_id order by pop) - 1) + (count(*) over (partition by role_id, pop) - 1) / 2.0) / (count(*) over w - 1) * 2 - 1 end::float8 x
    from cs window w as (partition by role_id)
  ), xs as (
    select cs.role_id, a.ax, a.x, cs.pick from cs join pf on pf.person_id = cs.person_id
      cross join lateral (values ('wc', pf.wc), ('ld', pf.ld), ('mp', pf.mp), ('ga', pf.ga)) a(ax, x)
    union all select cs.role_id, 'orig', og.g, cs.pick from cs join og on og.role_id = cs.role_id and og.cid = cs.id::text where og.g is not null
    union all select role_id, 'star', x, pick from rk
  ), g as (
    select ax, role_id, max(x) filter (where pick) px, avg(x) m, max(x) mx, min(x) mn, var_pop(x) vr from xs group by 1, 2 having count(*) > 1
  ), s as (
    select ax, count(*) n, sum(px - m) d, sum(mx - m) up, sum(m - mn) dn, sum(vr) va from g where px is not null and mx - mn >= 0.15 group by 1
  )
  select coalesce(jsonb_object_agg(ax, jsonb_build_object('n', n, 'v', round((
    case when d >= 0 then d / nullif(up, 0) else d / nullif(dn, 0) end
    * least(1, coalesce(abs(d) / nullif(sqrt(va), 0), 0) / 2.3) * least(1, n / 3.0))::numeric, 3))), '{}'::jsonb) from s
$function$;
revoke all on function public._taste_axes(uuid) from public, anon, authenticated;

do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.taste_recompute(uuid)'::regprocedure);
  n := regexp_replace(d, E'  d0 timestamptz;[^\n]*\nbegin\n', E'  d0 timestamptz;\n  rel boolean := coalesce((select (c.v->>\'on\')::boolean from app_config c where c.k = \'taste_rel\'), false);\n  rx jsonb;\n  skip_ax boolean;\nbegin\n');
  n := replace(n, E'    has_prior := true;\n', E'    skip_ax := rel and s.src = \'dna\' and s.via = \'dna\' and ((select count(*) from votes q where q.user_id = p_uid) >= 6\n      or coalesce((select r.bh->>\'sc\' from dna_result r where r.id::text = s.data->>\'dna_id\'), \'\') <> \'2\');\n    has_prior := has_prior or not skip_ax;\n');
  n := replace(n, 'if jsonb_typeof(s.data->ax) = ''number'' then', 'if jsonb_typeof(s.data->ax) = ''number'' and not skip_ax then');
  n := replace(n, E'  nvotes := jsonb_array_length(tv);\n', E'  nvotes := jsonb_array_length(tv);\n  if rel then rx := public._taste_axes(p_uid); end if;\n');
  n := replace(n, E'into vs, vn from jsonb_array_elements(tv) e;\n', E'into vs, vn from jsonb_array_elements(tv) e;\n    if rel then vn := coalesce((rx->ax->>\'n\')::int, 0); vs := coalesce((rx->ax->>\'v\')::real, 0) * vn; end if;\n');
  if n not like '%rel boolean :=%' or n not like '%has_prior or not skip_ax%' or n not like '%and not skip_ax then%' or n not like '%_taste_axes(p_uid)%' or n not like '%vs := coalesce((rx%' then
    raise exception 'taste_recompute 본문이 예상과 다름'; end if;
  execute n;
  d := pg_get_functiondef('public._owner_code(uuid)'::regprocedure);
  n := replace(d, 'where v.user_id = o and r.rtype ~', 'where not coalesce((select (c.v->>''on'')::boolean from app_config c where c.k = ''taste_rel''), false) and v.user_id = o and r.rtype ~');
  if n = d then raise exception '_owner_code 본문이 예상과 다름'; end if;
  execute n;
  -- 추천은 방향만 보는 코사인이라, 거의 0인 취향도 뚜렷한 취향과 같은 무게가 됐음: 취향이 약하면 무게도 줄임
  d := pg_get_functiondef((select oid from pg_proc where proname = 'taste_rec_cands' and pronamespace = 'public'::regnamespace));
  n := replace(d, '* coalesce(s0.axis, 0)', '* coalesce(s0.axis, 0) * (case when un < 0.3 and coalesce((select (c9.v->>''on'')::boolean from app_config c9 where c9.k = ''taste_rel''), false) then un / 0.3 else 1 end)');
  if n = d then raise exception 'taste_rec_cands 본문이 예상과 다름'; end if;
  execute n;
end $do$;
