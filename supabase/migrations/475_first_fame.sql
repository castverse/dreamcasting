-- 475: 첫 방문은 유명한 작품과 배우부터 (12/25 David 승인, 지인 테스트 피드백 "아는 작품과 배우가 없어요")
-- 첫 여섯 표(first_deck), 첫 화면 배우와 작품 카드(first_actors, first_works), VS 첫 다섯 판(vs_pair, vs_special 'easy')에만 씀. 그 뒤의 덱과 VS 점수는 그대로
-- 끄기: update app_config set v = jsonb_set(v, '{on}', 'false') where k = 'first_fame'
-- 유명작 이름 더하기와 빼기: 같은 줄의 works(늘 유명작으로 볼 제목), mute(유명작으로 보지 않을 제목). 판을 다시 열어도 제목으로 이어짐
-- 유명도는 우리 안에서 순서를 정할 때만 쓰고 화면과 공개 함수 값에는 싣지 않음

insert into app_config(k, v) values ('first_fame', '{"on": false, "vs_n": 5, "works": ["도깨비","태양의 후예","별에서 온 그대","사랑의 불시착","더 글로리","이태원 클라쓰","응답하라 1988","응답하라 1997","응답하라 1994","오징어 게임","킹덤","시그널","미생","나의 아저씨","스카이 캐슬","펜트하우스","빈센조","선재 업고 튀어","눈물의 여왕","무빙","폭싹 속았수다","이상한 변호사 우영우","재벌집 막내아들","꽃보다 남자","시크릿 가든","커피프린스 1호점","내 이름은 김삼순","대장금","파리의 연인","주몽","해를 품은 달","미스터 션샤인","호텔 델루나","쌈, 마이웨이","동백꽃 필 무렵","기생충","부산행","괴물","살인의 추억","올드보이","아저씨","범죄도시","신과함께","극한직업","베테랑","타짜","왕의 남자","광해, 왕이 된 남자","엽기적인 그녀","스파이더맨","아이언맨","배트맨","다크 나이트","어벤져스","해리 포터와 마법사의 돌","타이타닉","라라랜드","어바웃 타임","노팅 힐","이터널 선샤인","인셉션","인터스텔라","조커","프렌즈","셜록","왕좌의 게임","기묘한 이야기","너의 이름은.","슬램덩크","원피스","귀멸의 칼날","진격의 거인","짱구는 못말려","명탐정 코난","데스노트"], "mute": []}'::jsonb)
on conflict (k) do nothing;

create or replace function public._first_fame_on() returns boolean language sql stable security definer set search_path to 'public' as
$f$ select coalesce((select v->'on' = 'true'::jsonb from app_config where k = 'first_fame'), false) $f$;

-- 열린 판의 유명도 0~1: 적어 둔 제목은 1, 나머지는 한국어 위키백과 지난 7일 조회수(판 화제 재료). 1000회면 약 0.95
create or replace function public._first_topic_fame() returns table(tid text, f real) language sql stable security definer set search_path to 'public' as
$f$
  with cfg as (select v from app_config where k = 'first_fame')
  select t.id, (case when coalesce((select v->'mute' ? t.title from cfg), false) then 0
      when coalesce((select v->'works' ? t.title from cfg), false) then 1
      else least(0.95, ln(1 + case when t.buzz_meta->>'wiki7' ~ '^\d+$' then (t.buzz_meta->>'wiki7')::numeric else 0 end) / ln(800)) end)::real
  from topics t where t.closed_at is null and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now())
$f$;

-- 배우 유명도 0~1: 리그 영입 비용(언어판 수, 인기, 경력을 한국과 그 밖으로 나눠 매긴 등급). 비용이 없으면 위키백과 언어판 수로만
create or replace function public._first_person_fame() returns table(pid bigint, f real) language sql stable security definer set search_path to 'public' as
$f$
  select x.person_id, max(x.f)::real from (
    select p.person_id, case when p.cost >= 30 then 1 when p.cost >= 24 then 0.8 when p.cost >= 18 then 0.55 when p.cost >= 12 then 0.3 else 0.1 end f
    from fl_price p where p.round = (select max(round) from fl_price)
    union all
    select q.person_id, 0.55 from fl_fame q where q.sitelinks >= 25 and not exists (select 1 from fl_price p where p.person_id = q.person_id and p.round = (select max(round) from fl_price))) x
  group by 1
$f$;

-- 첫 화면 작품 카드
create or replace function public.first_works(p_lim integer default 6) returns jsonb language sql stable security definer set search_path to 'public' as
$f$
  select coalesce(jsonb_agg(jsonb_build_object('key', 'topic:' || z.id, 'tid', z.id, 'title', z.title, 'img', z.poster, 'cat', z.cat) order by z.sc desc), '[]'::jsonb) from (
    select t.id, t.title, t.cat, t.work->>'poster' poster, x.f * 40 + (abs(hashtext(t.id || current_date::text)) % 25) sc
    from _first_topic_fame() x join topics t on t.id = x.tid
    where _first_fame_on() and x.f >= 0.7 and coalesce(t.work->>'poster', '') <> ''
      and exists (select 1 from roles r where r.topic_id = t.id and r.slot is not null and r.stage in ('dream','rumor') and (select count(*) from candidates c where c.role_id = r.id and c.in_set) >= 4)
    order by sc desc limit greatest(2, least(coalesce(p_lim, 6), 20))) z
$f$;
grant execute on function public.first_works(integer) to anon, authenticated;

-- 첫 여섯 표 중 "다른 배우 찾기": 후보로 올릴 수 있는 배우인지 미리 확인(add_candidate와 같은 기준, 아무것도 쓰지 않음)
create or replace function public.cand_check(p_rid bigint, p_pid bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as
$f$
declare p people; rg int; c bigint;
begin
  if not exists (select 1 from roles where id = p_rid and stage in ('dream','rumor')) or not role_open(p_rid) then return jsonb_build_object('ok', false, 'why', '투표가 마감된 배역이에요'); end if;
  select * into p from people where id = p_pid;
  if p.id is null then return jsonb_build_object('ok', false, 'why', '배우 목록에서 골라 주세요'); end if;
  if coalesce(p.blocked, false) or _pool_blocked(p.id) then return jsonb_build_object('ok', false, 'why', '이 후보는 올릴 수 없어요'); end if;
  if p.died is not null then return jsonb_build_object('ok', false, 'why', '새 배역의 후보로 올리지 않는 배우예요'); end if;
  if _cand_minor(p_rid, p.id) then return jsonb_build_object('ok', false, 'why', '이 배역에는 올릴 수 없는 배우예요. 다른 배우를 골라 주세요'); end if;
  rg := role_gender(p_rid);
  if rg in (1,2) and p.gender in (1,2) and rg <> p.gender then
    return jsonb_build_object('ok', false, 'why', case when rg = 2 then '남자 배역이라 남자 배우만 고를 수 있어요' else '여자 배역이라 여자 배우만 고를 수 있어요' end); end if;
  select id into c from candidates where role_id = p_rid and in_set and (person_id = p.id or name = p.name) order by (person_id = p.id) desc nulls last limit 1;
  return jsonb_build_object('ok', true, 'cid', c, 'name', p.name);
end $f$;
grant execute on function public.cand_check(bigint, bigint) to anon, authenticated;
revoke execute on function public._first_fame_on(), public._first_topic_fame(), public._first_person_fame() from public, anon, authenticated;

-- 지금 서버에 있는 정의를 고침(정의가 예상과 다르면 멈춤)
create or replace function pg_temp.sub1(fn regprocedure, pairs text[]) returns void language plpgsql as
$f$
declare d text := pg_get_functiondef(fn); i int; n int;
begin
  for i in 1..array_length(pairs, 1) loop
    n := (length(d) - length(replace(d, pairs[i][1], ''))) / length(pairs[i][1]);
    if n < 1 then raise exception '% 정의가 예상과 달라 멈춤: %', fn, pairs[i][1]; end if;
    d := replace(d, pairs[i][1], pairs[i][2]);
  end loop;
  execute d;
end $f$;

select pg_temp.sub1('public.first_actors(integer)', array[
  ['+ (abs(hashtext(p.name || current_date::text)) % 25) sc', '+ (abs(hashtext(p.name || current_date::text)) % 25) + case when _first_fame_on() then 60 * coalesce(pf.f, 0) else 0 end sc'],
  ['left join nw on nw.nm = p.name', 'left join nw on nw.nm = p.name left join _first_person_fame() pf on pf.pid = c.pid
    where not _first_fame_on() or coalesce(pf.f, 0) >= 0.55']]);

select pg_temp.sub1('public._first_deck_bal(text,text,bigint[],integer)', array[
  ['v_x boolean; v_r int := 0;', 'v_x boolean; v_r int := 0; v_fame boolean := _first_fame_on(); v_top int;'],
  ['begin
  if v_pid is not null', 'begin
  v_top := case when v_fame then 6 else 9 end;
  if v_pid is not null'],
  ['with o as materialized (', 'with pf as materialized (select * from _first_person_fame() where v_fame),
  tf as materialized (select * from _first_topic_fame() where v_fame),
  o as materialized ('],
  ['order by (c0.pid is not distinct from v_pid) desc, (ft.a is null), c0.id) n', 'order by (c0.pid is not distinct from v_pid) desc, coalesce(pf.f, 0) desc, (ft.a is null), c0.id) n, coalesce(pf.f, 0) pf'],
  ['left join people p on p.id = c0.pid)', 'left join people p on p.id = c0.pid left join pf on pf.pid = c0.pid)'],
  ['from c1 where n <= 9)', 'from c1 where n <= v_top)'],
  ['where w.n <= 9 and', 'where w.n <= v_top and'],
  ['select x.rid, array[x.id, y.id, z.id, w.id] ids, u.sp,', 'select x.rid, array[x.id, y.id, z.id, w.id] ids, u.sp, (x.pf + y.pf + z.pf + w.pf) / 4 pf,'],
  ['select o.*, q.ids, q.sp,', 'select o.*, q.ids, q.sp, case when v_fame then 0.55 * coalesce(tf.f, 0) + 0.45 * q.pf else 0 end fm,'],
  ['left join heat h on h.topic_id = o.tid)', 'left join heat h on h.topic_id = o.tid left join tf on tf.tid = o.tid)'],
  ['''sp'', round(sp::numeric, 3))', '''sp'', round(sp::numeric, 3), ''fm'', round(fm::numeric, 3))'],
  ['    order by
', '    order by
      -- 475: 고른 배우, 작품, 배역과 바로 이어진 자리가 아니면 잘 알려지지 않은 판은 맨 뒤로
      case when v_fame and g >= 2 and (e->>''fm'')::float8 < 0.5 then 1 else 0 end,
'],
  ['1.0 * hr * (case when k = 1 then 3 else 1 end) +', '(case when v_fame then 4.0 * (e->>''fm'')::float8 + 0.6 * hr else 1.0 * hr * (case when k = 1 then 3 else 1 end) end) +']]);

select pg_temp.sub1('public.vs_pair(text,text,bigint[])', array[
  ['v_sid text := nullif(s, ''''); k int;', 'v_sid text := nullif(s, ''''); k int; ez text[]; ec bigint[];'],
  ['  foreach k in array array[60, 1000000] loop
', '  -- 475: 처음 몇 판(first_fame.vs_n)은 유명한 작품의 유명한 배우끼리. 그런 대결이 없으면 평소대로
  if _first_fame_on() and (select count(*) from (select 1 from vs_log l where coalesce(l.user_id::text, l.sid) in (me_key, v_sid) limit 20) x) < (select coalesce((v->>''vs_n'')::int, 5) from app_config where app_config.k = ''first_fame'') then
    select array_agg(x.tid) into ez from _first_topic_fame() x where x.f >= 0.6;
    select array_agg(c.id) into ec from candidates c join roles r on r.id = c.role_id join _first_person_fame() pf on pf.pid = c.person_id where r.topic_id = any(ez) and c.in_set and pf.f >= 0.55;
  end if;
  foreach k in array array[case when ec is null then 60 else 61 end, 60, 1000000] loop
    if k <> 61 then ez := null; ec := null; end if;
'],
  ['+ case when p.ispm then 150 else 0 end score', '+ case when p.ispm and ec is null then 150 else 0 end score'],
  ['where not (p.role_id = any(avoid)) and', 'where not (p.role_id = any(avoid)) and (ec is null or (p.lo = any(ec) and p.hi = any(ec))) and']]);

-- skip에 'easy'를 함께 보내면(화면에서 첫 다섯 판) 커플 대결도 유명한 작품과 배우로
select pg_temp.sub1('public.vs_special(text,text,text[])', array[
  ['declare t record;', 'declare ez boolean := ''easy'' = any(skip) and _first_fame_on(); t record;'],
  ['      order by (tp.id = prefer) desc nulls last, random()
    loop
      select r.id, r.ch into rm', '      order by (tp.id = prefer) desc nulls last, case when ez and coalesce((select x.f from _first_topic_fame() x where x.tid = tp.id), 0) < 0.6 then 1 else 0 end, random()
    loop
      select r.id, r.ch into rm'],
  ['order by (select count(*) from votes v where v.candidate_id = c.id) desc, c.id limit 4)', 'order by case when ez then coalesce((select x.f from _first_person_fame() x where x.pid = c.person_id), 0) else 0 end desc, (select count(*) from votes v where v.candidate_id = c.id) desc, c.id limit 4)']]);

-- 첫 여섯 표 중 게스트가 직접 찾은 배우(기기에 cid = -사람 번호로 둠)도 리포트에 넣음
select pg_temp.sub1('public.votes_dna(bigint[],bigint[])', array[
  ['''pick'', pc.name,', '''pick'', coalesce(pc.name, pp.name),'],
  ['from candidates c where c.role_id = r.id and (c.in_set or c.id = v.cid)))', 'from candidates c where c.role_id = r.id and (c.in_set or c.id = v.cid))
        || case when pc.id is null then jsonb_build_array(jsonb_build_object(''id'', v.cid, ''name'', pp.name, ''gap'', null, ''pop'', (select max(p.pop) from cast_pool p where p.person_id = pp.id)) || coalesce(public._onb_actor(pp.id), ''{}''::jsonb)) else ''[]''::jsonb end)'],
  ['join candidates pc on pc.id = v.cid and pc.role_id = r.id', 'left join candidates pc on pc.id = v.cid and pc.role_id = r.id left join people pp on v.cid < 0 and pp.id = -v.cid'],
  ['left join role_card rc on rc.role_id = r.id
', 'left join role_card rc on rc.role_id = r.id
  where pc.id is not null or pp.id is not null
']]);
