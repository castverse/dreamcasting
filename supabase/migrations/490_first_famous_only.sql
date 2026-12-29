-- 490: 첫 방문에는 널리 알려진 최신 작품과 배우, 배역만 (12/28 PT David)
-- 스위치 app_config first_fame.strict. 끄면 475, 476의 "유명한 것 먼저" 순서로 돌아감
--   skip_cats: 첫 방문에서 빼는 종류, recent: 이 해부터 최신작(그 전 작품은 점수 x 0.75라 모자랄 때만), min: 이보다 덜 알려진 작품은 뺌
update app_config set v = v || jsonb_build_object('strict', false, 'recent', 2016, 'min', 0.6, 'skip_cats', '["k2cn","k2jp","jp2k","bio"]'::jsonb,
  'works', (select jsonb_agg(distinct x) from jsonb_array_elements(v->'works' || '["재혼 황후","모범택시","스위트홈","낭만닥터 김사부","어벤져스: 둠스데이","듄: 파트 3","굿파트너","비밀의 숲","서울의 봄","파묘","파친코"]'::jsonb) x))
where k = 'first_fame';

create or replace function public._first_strict() returns boolean language sql stable security definer set search_path to 'public' as
$f$ select _first_fame_on() and coalesce((select v->'strict' = 'true'::jsonb from app_config where k = 'first_fame'), false) $f$;

create or replace function public._first_topic_fame() returns table(tid text, f real) language sql stable security definer set search_path to 'public' as
$f$
  with cfg as (select v, _first_strict() s, coalesce((v->>'recent')::int, 2016) rc from app_config where k = 'first_fame')
  select t.id, (case when coalesce(cfg.v->'mute' ? t.title, false) then 0
      -- 일본 애니메이션과 만화, 중국판과 일본판, 일본 작품, 실존 인물 판은 첫 방문에서 뺌
      when cfg.s and (coalesce(cfg.v->'skip_cats' ? t.cat, false) or t.src_medium = '애니메이션' or coalesce(t.work->>'region','') in ('cn','jp')) then 0
      else case when coalesce(cfg.v->'works' ? t.title, false) then 1
        else least(0.95, ln(1 + case when t.buzz_meta->>'wiki7' ~ '^\d+$' then (t.buzz_meta->>'wiki7')::numeric else 0 end) / ln(800)) end
        * case when cfg.s and t.work->>'year' ~ '^\d{4}' and left(t.work->>'year', 4)::int < cfg.rc then 0.75 else 1 end end)::real
  from topics t cross join cfg where t.closed_at is null and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now())
$f$;

-- 첫 방문에 내도 되는 배역: 알려진 작품이고, 알려진 후보가 셋 이상이며 넷째도 신인이 아님.
-- 한국 배우는 0.55 이상이면 알려진 배우, 0.3 미만은 신인으로 봄. 해외 배우는 한국 관객 기준으로 한 단계 높게
create or replace function public._first_ok_roles() returns table(rid bigint, tid text, pos int, f real, ids bigint[], pids bigint[]) language sql stable security definer set search_path to 'public' as
$f$
  with pf as materialized (select * from _first_person_fame()),
  c as (select r.id rid, r.topic_id tid, r.pos, x.f, c.id, c.person_id pid, pf.f pf, pf.f >= case when p.region = 'kr' then 0.55 else 0.8 end hi
    from _first_topic_fame() x join roles r on r.topic_id = x.tid join candidates c on c.role_id = r.id and c.in_set
      join people p on p.id = c.person_id join pf on pf.pid = c.person_id
    where x.f >= coalesce((select (v->>'min')::real from app_config where k = 'first_fame'), 0.6) and r.slot is not null and r.stage in ('dream','rumor')
      and pf.f >= case when p.region = 'kr' then 0.3 else 0.55 end)
  select rid, tid, pos, f, (array_agg(id order by hi desc, pf desc, id))[1:greatest(4, count(*) filter (where hi))::int], (array_agg(pid order by hi desc, pf desc, id))[1:greatest(4, count(*) filter (where hi))::int] from c
  group by rid, tid, pos, f having count(*) >= 4 and count(*) filter (where hi) >= 3
$f$;
revoke execute on function public._first_strict(), public._first_ok_roles(), public._first_topic_fame() from public, anon, authenticated;

-- 첫 화면 배역 카드(작품마다 앞 배역 하나, 함께 보일 후보 네 명)
create or replace function public.first_roles(p_lim int default 6) returns jsonb language sql stable security definer set search_path to 'public' as
$f$
  select coalesce(jsonb_agg(jsonb_build_object('rid', z.rid, 'tid', z.tid, 'ch', z.ch, 'rt', z.rtype, 'title', z.title, 'img', z.poster, 'cc', 'buzz', 'cands', to_jsonb(z.ids[1:4])) order by z.sc desc), '[]'::jsonb) from (
    select q.*, t.title, t.work->>'poster' poster, q.f * 100 + (abs(hashtext('r' || q.tid || current_date::text)) % 25) sc
    from (select distinct on (o.tid) o.*, r.ch, r.rtype from _first_ok_roles() o join roles r on r.id = o.rid where _first_strict() and coalesce(r.ch, '') <> '' order by o.tid, o.pos, o.rid) q
    join topics t on t.id = q.tid where coalesce(t.work->>'poster', '') <> ''
    order by sc desc limit greatest(2, least(coalesce(p_lim, 6), 20))) z
$f$;
grant execute on function public.first_roles(int) to anon, authenticated;

create or replace function pg_temp.sub1(fn regprocedure, pairs text[]) returns void language plpgsql as
$f$
declare d text := pg_get_functiondef(fn); i int; n int;
begin
  for i in 1..array_length(pairs, 1) loop
    n := (length(d) - length(replace(d, pairs[i][1], ''))) / length(pairs[i][1]);
    if n <> 1 then raise exception '% 정의가 예상과 달라 멈춤(%): %', fn, n, pairs[i][1]; end if;
    d := replace(d, pairs[i][1], pairs[i][2]);
  end loop;
  execute d;
end $f$;

select pg_temp.sub1('public.first_works(integer)', array[
  ['x.f * 40 +', 'x.f * case when _first_strict() then 100 else 40 end +'],
  ['and exists (select 1 from roles r', 'and (not _first_strict() or t.id in (select o.tid from _first_ok_roles() o))
      and exists (select 1 from roles r']]);

-- 배우 카드: 누구나 아는 배우(0.8 이상)이고, 첫 방문에 내도 되는 배역의 후보인 사람만
select pg_temp.sub1('public.first_actors(integer)', array[
  ['where not _first_fame_on() or coalesce(pf.f, 0) >= 0.55', 'where (not _first_fame_on() or coalesce(pf.f, 0) >= 0.55)
      and (not _first_strict() or (coalesce(pf.f, 0) >= 0.8 and c.pid in (select unnest(o.pids) from _first_ok_roles() o)))']]);

-- 켜기(화면 배포 뒤): update app_config set v = jsonb_set(v, '{strict}', 'true') where k = 'first_fame';
select pg_temp.sub1('public._first_deck_bal(text,text,bigint[],integer)', array[
  ['v_top int;
begin', 'v_top int; v_strict boolean := _first_strict(); v_mine boolean := false;
begin'],
  ['  with pf as materialized', '  if v_strict and v_pid is not null then v_mine := exists (select 1 from _first_ok_roles() o where v_pid = any(o.pids) and not (o.rid = any(coalesce(p_done, ''{}'')))); end if;

  with okr as materialized (select * from _first_ok_roles() where v_strict),
  pf as materialized'],
  -- 직접 고른 작품과, 알려진 자리가 하나도 없는 배우의 자리만 예외
  ['      and not (r.id = any(coalesce(p_done, ''{}'')))),', '      and not (r.id = any(coalesce(p_done, ''{}'')))
      and (not v_strict or r.id in (select okr.rid from okr) or (p_kind = ''w'' and t.id = p_key)
        or (v_pid is not null and not v_mine and exists (select 1 from candidates c where c.role_id = r.id and c.in_set and c.person_id = v_pid)))),'],
  ['where c.in_set and c.person_id is not null),', 'where c.in_set and c.person_id is not null
      and (not v_strict or c.person_id = v_pid or not exists (select 1 from okr where okr.rid = c.role_id) or c.id in (select unnest(okr.ids) from okr where okr.rid = c.role_id))),'],
  ['where not (tid = any(v_tids)) or (why = ''w''', 'where not (tid = any(v_tids)) or (v_strict and (select count(*) from unnest(v_tids) t where t = tid) < 2) or (why = ''w'''],
  ['      -- 475: 고른 배우', '      -- 490: 알려진 작품이 모자라면 같은 작품의 다른 배역을 뒤에
      case when v_strict and why <> ''w'' and tid = any(v_tids) then 1 else 0 end,
      -- 475: 고른 배우']]);
