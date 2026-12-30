-- 506 취향 깊이(가볍게, 즐겨 보는, 깊이)를 첫 고르기에서 짐작해 첫 덱에 반영(12/30 David: "좋아. 준비만 해둬."). 스위치 app_config taste_depth는 끈 채로 둠.
-- 꺼져 있으면 first_pick4는 예전과 똑같고 아무것도 저장하지 않음. 판정은 유저에게 보여 주지 않고 어떤 읽기 함수로도 내보내지 않음. AI 호출 없음.
insert into app_config(k, v) values ('taste_depth', '{"on": false, "deep": 7, "mid": 3}') on conflict (k) do nothing;

create table if not exists public.taste_depth(sid text primary key, user_id uuid references auth.users(id) on delete cascade, score int not null, band text not null, parts jsonb not null, n int not null default 0, test_tag text, updated_at timestamptz not null default now());
alter table public.taste_depth enable row level security;
revoke all on public.taste_depth from public, anon, authenticated;

-- 점수: 보여 준 후보 0, 직접 찾은 것은 유명 1, 보통 2, 덜 알려짐 3. 고른 배우가 고른 작품의 주연이면 +1, 조연이면 +2(합쳐 2까지).
-- 표로 바로잡기(네 표 이상): 덜 알려진 배우를 절반 이상 고르면 +2, 모두 아주 유명한 배우면 -1. p_c는 후보 번호, 후보 풀에서 온 배우는 음수 사람 번호
create or replace function public._taste_depth(p_w text[], p_a bigint[], p_c bigint[] default '{}') returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  with cf as (select (select v from app_config where k = 'first_taste') t, (select v from app_config where k = 'first_fame') f, (select v from app_config where k = 'taste_depth') d),
  pf as materialized (select * from _first_person_fame()),
  w as (select x.k, i.title, i.pop from (select distinct coalesce((select topic_tmdb_key(t.work) from topics t where t.id = z.id), z.id) k from unnest((coalesce(p_w, '{}'))[1:2]) z(id)) x left join ip_work i on i.key = x.k),
  ws as (select w.k, case when cf.t->'works' ? w.k then 0 when cf.f->'works' ? w.title or exists (select 1 from ott_top10 o where o.tkey = w.k) then 1 when coalesce(w.pop, 0) >= 4 then 2 else 3 end s from w, cf),
  a as (select distinct p.id, p.name, p.tmdb_id from unnest((coalesce(p_a, '{}'))[1:2]) z(id) join people p on p.id = z.id),
  sa as (select a.id, case when cf.t->'actors' ? a.name then 0 when coalesce(pf.f, 0) >= 0.8 then 1 when coalesce(pf.f, 0) >= 0.5 then 2 else 3 end s from a cross join cf left join pf on pf.pid = a.id),
  lk as (select least(2, coalesce(sum(case when c.o <= 1 then 1 else 2 end), 0))::int s from (select min(c.ord) o from w join ip_cast c on c.key = w.k join a on a.tmdb_id = c.tmdb_person group by w.k, a.id) c),
  v as (select count(*) n, count(*) filter (where coalesce(pf.f, 0) < 0.5) lo, count(*) filter (where pf.f >= 0.8) hi
    from (select case when z.c < 0 then -z.c else (select c.person_id from candidates c where c.id = z.c) end pid from unnest((coalesce(p_c, '{}'))[1:12]) z(c)) q left join pf on pf.pid = q.pid where q.pid is not null),
  s as (select coalesce((select sum(s) from ws), 0)::int sw, coalesce((select sum(s) from sa), 0)::int sp, lk.s sl,
    case when v.n < 4 then 0 when v.lo * 2 >= v.n then 2 when v.hi = v.n then -1 else 0 end sv, v.n from lk, v),
  t as (select s.*, greatest(0, sw + sp + sl + sv) tot from s)
  select jsonb_build_object('score', tot, 'band', case when tot >= coalesce((cf.d->>'deep')::int, 7) then 'deep' when tot >= coalesce((cf.d->>'mid')::int, 3) then 'mid' else 'light' end,
    'n', n, 'parts', jsonb_build_object('works', sw, 'actors', sp, 'link', sl, 'votes', sv)) from t, cf
$f$;
revoke all on function public._taste_depth(text[], bigint[], bigint[]) from public, anon, authenticated;

-- 유명도로 거르지 않은 배역: 고른 배우가 후보인 자리 먼저, 그다음 고른 작품과 장르가 많이 겹치는 판. 후보는 덜 알려진 배우부터
create or replace function public._depth_rows(p_w text[], p_a bigint[], p_done bigint[], p_skip text[], p_lim int) returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  with pf as materialized (select * from _first_person_fame()),
  g as (select distinct x from (select coalesce((select topic_tmdb_key(t.work) from topics t where t.id = z.id), z.id) k from unnest(coalesce(p_w, '{}')) z(id)) q join ip_work i on i.key = q.k cross join lateral unnest(i.genres) x),
  o as (select r.id rid, r.topic_id tid, r.pos, t.cat, (select c.id from candidates c where c.role_id = r.id and c.in_set and c.person_id = any(coalesce(p_a, '{}')) order by c.id limit 1) mine,
      (select count(*) from g where t.work->'genres' ? g.x::text) ov
    from roles r join topics t on t.id = r.topic_id
    where r.slot is not null and r.stage in ('dream','rumor') and t.closed_at is null and t.opens_at <= now() and now() < t.closes_at and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false)
      and t.cat not in ('bio','k2jp','k2cn') and r.id <> all(coalesce(p_done, '{}')) and r.topic_id <> all(coalesce(p_skip, '{}'))
      and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4),
  p as (select * from (select o.*, row_number() over (partition by tid order by (mine is not null) desc, pos, rid) k from o where mine is not null or ov > 0) z where k = 1
    order by (mine is not null) desc, ov desc, hashtext(tid || current_date::text) limit p_lim)
  select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'cat', cat, 'why', case when mine is not null then 'a' else 'g' end, 'ax', 5,
    'cands', (select to_jsonb(array_agg(c.id)) from (select c.id from candidates c left join pf on pf.pid = c.person_id where c.role_id = p.rid and c.in_set and c.person_id is not null order by (c.id = p.mine) desc nulls last, coalesce(pf.f, 0), c.id limit 4) c))
    order by (mine is not null) desc, ov desc), '[]') from p
$f$;
revoke all on function public._depth_rows(text[], bigint[], bigint[], text[], int) from public, anon, authenticated;

-- 첫 덱에 섞기: 가볍게는 그대로, 즐겨 보는은 한 자리, 깊이는 세 자리. 직접 고른 작품과 배우의 배역(w, w2, a)은 건드리지 않음
create or replace function public._depth_mix(p_deck jsonb, p_w text[], p_a bigint[], p_done bigint[]) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $f$
declare b text := _taste_depth(p_w, p_a)->>'band'; n int; x jsonb; i int; k int := 0;
begin
  n := case b when 'deep' then 3 when 'mid' then 1 else 0 end;
  if n = 0 then return p_deck; end if;
  x := _depth_rows(p_w, p_a, coalesce(p_done, '{}') || array(select (e->>'rid')::bigint from jsonb_array_elements(p_deck) e), array(select e->>'tid' from jsonb_array_elements(p_deck) e), n);
  for i in reverse jsonb_array_length(p_deck) - 1 .. 2 loop
    exit when k >= jsonb_array_length(x);
    if coalesce(p_deck->i->>'why', '') not in ('w','w2','a') then p_deck := jsonb_set(p_deck, array[i::text], x->k); k := k + 1; end if;
  end loop;
  return p_deck;
end $f$;
revoke all on function public._depth_mix(jsonb, text[], bigint[], bigint[]) from public, anon, authenticated;

-- 여섯 표 뒤 점수를 다시 셈해 남김. 스위치가 꺼져 있으면 아무 일도 하지 않음. 결과는 돌려주지 않음
create or replace function public.taste_depth_put(p_sid text, p_w text[], p_a bigint[], p_c bigint[]) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare d jsonb;
begin
  if not coalesce((select v->'on' = 'true'::jsonb from app_config where k = 'taste_depth'), false) then return; end if;
  if p_sid is null or length(p_sid) not between 8 and 40 then return; end if;
  perform api_quota_hit('taste_depth', 60, 300);
  if exists (select 1 from taste_depth where sid = p_sid and user_id is not null and user_id is distinct from auth.uid()) then return; end if;
  d := _taste_depth(p_w, p_a, p_c);
  insert into taste_depth(sid, user_id, score, band, parts, n, test_tag) values (p_sid, auth.uid(), (d->>'score')::int, d->>'band', d->'parts', (d->>'n')::int, case when p_sid like 'qa\_%' then 'qa' end)
  on conflict (sid) do update set user_id = coalesce(auth.uid(), taste_depth.user_id), score = excluded.score, band = excluded.band, parts = excluded.parts, n = excluded.n, updated_at = now();
end $f$;
revoke all on function public.taste_depth_put(text, text[], bigint[], bigint[]) from public;
grant execute on function public.taste_depth_put(text, text[], bigint[], bigint[]) to anon, authenticated;

-- first_pick4: 서버에 있는 지금 정의에서 마지막 return 앞에 한 줄만 더함
do $do$
declare d text := pg_get_functiondef('public.first_pick4'::regproc); a text := E'  end if;\n  return v_out;\nend';
begin
  if d like '%_depth_mix%' then return; end if;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'first_pick4 모양이 달라졌음'; end if;
  execute replace(d, a, E'  end if;\n  if coalesce((select v->''on'' = ''true''::jsonb from app_config where k = ''taste_depth''), false) then v_out := public._depth_mix(v_out, p_w, p_a, p_done); end if;\n  return v_out;\nend');
end $do$;
