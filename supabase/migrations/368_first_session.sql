-- 368 첫 세션 동선(12/18 David, 프로젝트 문서 first-session-flow-2026-12-18.md)
-- 1) _cand_ax: 후보 한 명의 여섯 축 값(배역 결 네 축 = 배우 연기 결 film_type 평균, 원작 거리 = 배역 분석 카드 orig_gap, 인지도 = 인기 단계)
-- 2) first_deck: 입구에서 고른 카드(배우 a, 작품 w, 배역 r, 아무거나 h)를 따라가는 경로 판 + 일부러 결을 바꾼 탐색 판 2개(4번째, 7번째).
--    판마다 후보 4명은 지금 가장 불확실한 축에서 양 끝 둘씩 고름(적응형 출제). 공개 정보만 씀(득표 없음)
-- 3) first_prof: 방문 번호별 첫 세션 프로필 저장(화면이 행동 신호 가중 평균으로 계산한 값). 데이터 세트 mart.first_profile
-- 4) mart.guest_role_pref: 게스트 배역 체험 표(ux_events guest_vote)를 VS처럼 묶은 데이터 세트

create or replace function public._cand_ax(p_cid bigint)
returns jsonb language sql stable security definer set search_path = public as $$
  with c as (select c.id, c.person_id, c.role_id from candidates c where c.id = p_cid),
  a as (select public._onb_actor(c.person_id) j from c),
  g as (
    select (select e->>'orig_gap' from jsonb_array_elements(coalesce(rc.card->'cands','[]'::jsonb)) e where (e->>'id')::bigint = c.id limit 1) gap
    from c left join role_card rc on rc.role_id = c.role_id)
  select jsonb_build_object(
    'v', jsonb_build_array(
      (a.j->'ft'->>0)::real, (a.j->'ft'->>1)::real, (a.j->'ft'->>2)::real, (a.j->'ft'->>3)::real,
      case when g.gap like '%가까%' then -1 when g.gap like '%보통%' then 0 when g.gap like '%새%' or g.gap like '%멀%' or g.gap like '%멂%' then 1 end,
      (a.j->>'st')::real))
  from a, g
$$;
revoke execute on function public._cand_ax(bigint) from public, anon, authenticated;

create or replace function public.first_deck(p_kind text, p_key text default null, p_done bigint[] default '{}', p_prof jsonb default null, p_lim int default 8)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_lim int := greatest(3, least(coalesce(p_lim, 8), 10));
  v_ord int[];
  v_rows jsonb := '[]'::jsonb;
  v_path jsonb; v_x jsonb; v_all jsonb; r jsonb; i int := 0; v_ax int; v_c bigint[]; v_anchor bigint;
  v_pid bigint := case when p_kind = 'a' and p_key ~ '^\d+$' then p_key::bigint end;
  v_tmdb text; v_gen jsonb; v_cat text;
begin
  -- 축 순서: 불확실성(p_prof.u, 6개) 큰 순. 없으면 배역 결 네 축, 원작 거리, 인지도 순
  select array_agg(k order by u desc, k) into v_ord from (
    select k, coalesce((p_prof->'u'->>(k))::real, 1 - k * 0.01) u from generate_series(0,5) k) z;
  if p_kind = 'w' then select t.work->>'tmdb', t.work->'genres', t.cat into v_tmdb, v_gen, v_cat from topics t where t.id = p_key; end if;

  with o as materialized (
    select r.id rid, r.topic_id tid, r.rtype, r.pos, t.cat, t.work->'genres' gen, t.work->>'tmdb' tmdb, coalesce(t.buzz, 0) buzz
    from roles r join topics t on t.id = r.topic_id
    where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id)
      and not (r.id = any(coalesce(p_done, '{}')))
      and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4),
  heat as (select r2.topic_id, count(*) n from votes v join roles r2 on r2.id = v.role_id where v.created_at > now() - interval '30 days' group by 1),
  sc as (
    select o.*, coalesce(h.n,0) + o.buzz * 0.2 + (abs(hashtext(o.tid || o.rid::text || current_date::text)) % 30) hk,
      case
        when p_kind = 'a' and exists (select 1 from candidates c where c.role_id = o.rid and c.in_set and c.person_id = v_pid) then 'a'
        when p_kind = 'w' and o.tid = p_key then 'w'
        when p_kind = 'w' and v_tmdb is not null and o.tmdb = v_tmdb then 'w2'
        when p_kind = 'w' and o.cat = v_cat and o.gen ?| array(select jsonb_array_elements_text(coalesce(v_gen,'[]'))) then 'g'
        when p_kind = 'r' and o.rtype = p_key then 'r'
        else null end why
    from o left join heat h on h.topic_id = o.tid),
  pth as (
    select * from (
      select sc.*, row_number() over (partition by tid order by pos, rid) tk from sc
      where why is not null or p_kind not in ('a','w','r')) z
    where tk <= case when why = 'w' then 2 else 1 end),
  pth2 as (
    select jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', coalesce(why, 'h'), 'cat', cat) order by
      case why when 'a' then 0 when 'w' then 0 when 'r' then 1 when 'w2' then 1 when 'g' then 2 else 3 end, hk desc) j
    from (select * from pth order by case why when 'a' then 0 when 'w' then 0 when 'r' then 1 when 'w2' then 1 when 'g' then 2 else 3 end, hk desc limit v_lim) q)
  select coalesce(j, '[]') into v_path from pth2;

  -- 경로 판이 모자라면 화제 순으로 채움
  if jsonb_array_length(v_path) < v_lim - 2 then
    select v_path || coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', 'h', 'cat', cat)), '[]') into v_path from (
      select * from (
      select distinct on (r.topic_id) r.topic_id tid, r.id rid, t.cat, coalesce(t.buzz,0) b
      from roles r join topics t on t.id = r.topic_id
      where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id) and not (r.id = any(coalesce(p_done,'{}')))
        and not exists (select 1 from jsonb_array_elements(v_path) e where e->>'tid' = r.topic_id)
        and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4
      order by r.topic_id, r.pos, r.id) z0
      order by b desc limit greatest(0, v_lim - 2 - jsonb_array_length(v_path))) z;
  end if;

  -- 탐색 판 2개: 경로 판에 없는 종류(cat)에서, 화제 순
  select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'why', 'x', 'cat', cat)), '[]') into v_x from (
    select * from (
      select distinct on (t.cat) r.topic_id tid, r.id rid, t.cat, coalesce(t.buzz,0) + (abs(hashtext(r.topic_id || current_date::text)) % 20) b
      from roles r join topics t on t.id = r.topic_id
      where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id) and not (r.id = any(coalesce(p_done,'{}')))
        and t.cat not in (select e->>'cat' from jsonb_array_elements(v_path) e)
        and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4
      order by t.cat, coalesce(t.buzz,0) desc, r.pos) z
    order by b desc limit 2) q;

  -- 합치기: 탐색 판은 4번째, 7번째 자리
  v_all := '[]';
  for r in select value from jsonb_array_elements(v_path) loop
    if jsonb_array_length(v_all) in (3, 6) and jsonb_array_length(v_x) > 0 then
      v_all := v_all || jsonb_build_array(v_x->0); v_x := v_x - 0;
    end if;
    exit when jsonb_array_length(v_all) >= v_lim;
    v_all := v_all || jsonb_build_array(r);
  end loop;
  while jsonb_array_length(v_all) < v_lim and jsonb_array_length(v_x) > 0 loop v_all := v_all || jsonb_build_array(v_x->0); v_x := v_x - 0; end loop;

  -- 판마다 후보 4명: 이 판에서 볼 축(불확실한 축을 돌아가며)의 양 끝 둘씩. 배우 경로면 그 배우를 꼭 넣음
  for r in select value from jsonb_array_elements(v_all) loop
    v_ax := v_ord[(i % 6) + 1]; i := i + 1;
    v_anchor := case when r->>'why' = 'a' then (select c.id from candidates c where c.role_id = (r->>'rid')::bigint and c.in_set and c.person_id = v_pid limit 1) end;
    with cc as (
      select c.id, (public._cand_ax(c.id)->'v'->>v_ax)::real x, row_number() over (order by c.id) rn
      from candidates c where c.role_id = (r->>'rid')::bigint and c.in_set and c.person_id is not null and c.id is distinct from v_anchor),
    lo as (select id, row_number() over (order by x, rn) k from cc where x is not null),
    hi as (select id, row_number() over (order by x desc, rn) k from cc where x is not null),
    pick as (
      select id from lo where k <= 2
      union select id from hi where k <= 2),
    fill as (select id, 0 o from pick union all select id, 1 o from cc where id not in (select id from pick))
    select array(select v_anchor where v_anchor is not null union all (select id from fill order by o, id limit case when v_anchor is null then 4 else 3 end)) into v_c;
    v_rows := v_rows || jsonb_build_array(r || jsonb_build_object('cands', to_jsonb(v_c), 'ax', v_ax));
  end loop;
  return v_rows;
end $$;
grant execute on function public.first_deck(text, text, bigint[], jsonb, int) to anon, authenticated;

create table if not exists public.first_prof (
  sid text primary key,
  user_id uuid,
  entry text,
  prof jsonb not null,
  n int not null default 0,
  test_tag text,
  updated_at timestamptz not null default now());
alter table public.first_prof enable row level security;
revoke all on public.first_prof from anon, authenticated;

create or replace function public.first_prof_put(p_sid text, p_entry text, p_prof jsonb, p_n int)
returns boolean language plpgsql volatile security definer set search_path = public as $$
begin
  if p_sid is null or length(p_sid) < 8 or length(coalesce(p_prof::text,'')) > 4000 then return false; end if;
  perform api_quota_hit('first_prof', 300, 1500);
  insert into first_prof(sid, user_id, entry, prof, n, test_tag)
  values (p_sid, auth.uid(), left(p_entry, 8), p_prof, greatest(0, least(coalesce(p_n,0), 500)), case when p_sid like 'qa\_%' then 'qa' end)
  on conflict (sid) do update set user_id = coalesce(auth.uid(), first_prof.user_id), entry = coalesce(first_prof.entry, excluded.entry),
    prof = excluded.prof, n = excluded.n, updated_at = now();
  return true;
end $$;
grant execute on function public.first_prof_put(text, text, jsonb, int) to anon, authenticated;

create or replace view mart.first_profile as
  select (date_trunc('week', f.updated_at))::date wk, f.entry,
    case when f.n >= 6 then '6+' when f.n >= 3 then '3-5' else '0-2' end votes_band,
    count(*) devices,
    round(avg((f.prof->'m'->>0)::numeric), 2) wc, round(avg((f.prof->'m'->>1)::numeric), 2) ld,
    round(avg((f.prof->'m'->>2)::numeric), 2) mp, round(avg((f.prof->'m'->>3)::numeric), 2) ga,
    round(avg((f.prof->'m'->>4)::numeric), 2) orig, round(avg((f.prof->'m'->>5)::numeric), 2) star,
    count(*) filter (where f.user_id is not null) saved
  from public.first_prof f
  where f.test_tag is null and f.sid not like 'qa\_%'
    and not exists (select 1 from ux_device d where d.sid = f.sid and d.test_tag is not null)
  group by 1, 2, 3;

create or replace view mart.guest_role_pref as
  select (date_trunc('week', e.created_at))::date wk, e.role_id, e.topic_id,
    coalesce(e.candidate_id, -((e.meta->>'pid')::bigint)) pick_key,
    coalesce(c.name, pe.name) name, coalesce(c.person_id, (e.meta->>'pid')::bigint) person_id,
    count(*) picks, count(distinct e.sid) devices
  from ux_events e
  left join candidates c on c.id = e.candidate_id
  left join people pe on c.id is null and pe.id = (e.meta->>'pid')::bigint
  where e.kind = 'guest_vote' and e.user_id is null and e.test_tag is null and e.sid not like 'qa\_%'
    and not exists (select 1 from ux_device d where d.sid = e.sid and d.test_tag is not null)
  group by 1, 2, 3, 4, 5, 6;

insert into mart.catalog(name, title, grain, measures, k_col, note) values
  ('first_profile', '첫 세션 취향 프로필(입구별)', '주 x 입구(배우, 작품, 배역, 아무거나) x 표 수 구간', 'devices, 여섯 축 평균, saved', 'devices', '방문 번호 단위, 행동 신호 가중 평균, 테스트와 QA 제외'),
  ('guest_role_pref', '게스트 배역 체험 표', '주 x 배역 x 고른 배우', 'picks, devices', 'devices', '저장하지 않은 게스트의 배역 선택, 테스트와 QA 제외')
on conflict (name) do update set title = excluded.title, grain = excluded.grain, measures = excluded.measures, note = excluded.note;
