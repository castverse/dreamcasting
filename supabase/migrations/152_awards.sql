-- 152 시상식과 수상 실적(12/1 David)
-- award_event(시상식 회차) > award_cat(부문) > award_nom(후보). 운영자가 후보와 결과를 넣으면
--   1) 우리 DB 배우가 후보면 촉에 "받을까?" 예측이 자동으로 열리고(시상식 1시간 전 마감)
--   2) 결과를 넣는 순간 정산되고, 그 배우 팬에게 수상 알림이 감
-- award_hist: 위키데이터(P166 수상)에서 가져온 지난 수상 기록. 배우 페이지 "수상 실적"에 씀

create table if not exists award_event (
  id bigserial primary key, name text not null, name_ko text, held_at timestamptz not null, kind text default 'film', url text,
  created_at timestamptz default now(), unique (name, held_at));
create table if not exists award_cat (
  id bigserial primary key, event_id bigint not null references award_event(id), name_ko text not null, name text,
  decided_at timestamptz, unique (event_id, name_ko));
create table if not exists award_nom (
  id bigserial primary key, cat_id bigint not null references award_cat(id), nominee text not null, work text,
  person_id bigint references people(id), won boolean, src text, created_at timestamptz default now(), unique (cat_id, nominee));
create table if not exists award_hist (
  person_id bigint not null references people(id), award_qid text not null, label_ko text, label_en text,
  year int, work text, src text default 'wikidata', primary key (person_id, award_qid, year));
alter table award_event enable row level security; alter table award_cat enable row level security;
alter table award_nom enable row level security; alter table award_hist enable row level security;
create policy "award read" on award_event for select using (true);
create policy "award read" on award_cat for select using (true);
create policy "award read" on award_nom for select using (true);
create policy "award read" on award_hist for select using (true);

-- 이름으로 배우 찾기(이름, 영어 이름, 별칭)
create or replace function award_match(nm text) returns bigint language sql stable security definer set search_path = public as $$
  select id from people where not coalesce(blocked, false) and (name = trim(nm) or name_en = trim(nm) or trim(nm) = any(coalesce(aliases, '{}')))
  order by fans desc nulls last, pop desc nulls last limit 1
$$;

-- 운영자: 시상식, 부문, 후보, 결과
create or replace function award_event_put(nm text, nm_ko text, at timestamptz, k text default 'film', u text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare i bigint;
begin
  perform op_check();
  insert into award_event(name, name_ko, held_at, kind, url) values (trim(nm), nullif(trim(nm_ko), ''), at, coalesce(k, 'film'), nullif(trim(u), ''))
  on conflict (name, held_at) do update set name_ko = excluded.name_ko, kind = excluded.kind, url = coalesce(excluded.url, award_event.url) returning id into i;
  return i;
end $$;

-- rows: [{"nominee":"전도연","work":"가능한 사랑"}, ...]
create or replace function award_nom_put(eid bigint, cat text, rows jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare cid bigint; r jsonb; n int := 0; m int := 0; pid bigint;
begin
  perform op_check();
  insert into award_cat(event_id, name_ko) values (eid, trim(cat)) on conflict (event_id, name_ko) do update set name_ko = excluded.name_ko returning id into cid;
  for r in select * from jsonb_array_elements(rows) loop
    continue when coalesce(trim(r->>'nominee'), '') = '';
    pid := award_match(r->>'nominee');
    insert into award_nom(cat_id, nominee, work, person_id, src) values (cid, trim(r->>'nominee'), nullif(trim(r->>'work'), ''), pid, nullif(r->>'src', ''))
    on conflict (cat_id, nominee) do update set work = excluded.work, person_id = coalesce(excluded.person_id, award_nom.person_id);
    n := n + 1; if pid is not null then m := m + 1; end if;
  end loop;
  return jsonb_build_object('cat', cid, 'added', n, 'matched', m);
end $$;

-- 결과: 이 부문 수상 후보 하나를 정하면 나머지는 false. 촉 정산과 팬 알림
create or replace function award_result(cid bigint, nid bigint) returns void language plpgsql security definer set search_path = public as $$
declare w record;
begin
  perform op_check();
  if not exists (select 1 from award_nom where id = nid and cat_id = cid) then raise exception '후보를 찾지 못했어요'; end if;
  update award_nom set won = (id = nid) where cat_id = cid;
  update award_cat set decided_at = now() where id = cid;
  select n.*, c.name_ko cat, e.name_ko ev, e.name evn into w from award_nom n join award_cat c on c.id = n.cat_id join award_event e on e.id = c.event_id where n.id = nid;
  if w.person_id is not null then
    insert into notices(user_id, kind, person_id, body)
    select f.user_id, 'award', w.person_id, format('%s 배우가 %s %s을(를) 받았어요%s', w.nominee, coalesce(w.ev, w.evn), w.cat, case when w.work is not null then format(' (%s)', w.work) else '' end)
    from fan_follows f where f.person_id = w.person_id;
  end if;
  perform pm_settle();
end $$;

create or replace function award_admin() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform op_check();
  return coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'name_ko', e.name_ko, 'at', e.held_at, 'kind', e.kind, 'url', e.url,
    'cats', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name_ko, 'decided', c.decided_at,
      'noms', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'nominee', n.nominee, 'work', n.work, 'pid', n.person_id, 'won', n.won) order by n.id), '[]') from award_nom n where n.cat_id = c.id)) order by c.id), '[]')
      from award_cat c where c.event_id = e.id)) order by e.held_at desc)
    from award_event e where e.held_at > now() - interval '120 days'), '[]'::jsonb);
end $$;

-- 배우 페이지: 수상 실적(우리 DB 결과와 위키데이터 기록)과 다가올 후보
create or replace function person_awards(pid bigint) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'won', coalesce((select jsonb_agg(x order by (x->>'year')::int desc nulls last) from (
        select jsonb_build_object('year', extract(year from e.held_at at time zone 'Asia/Seoul')::int, 'award', coalesce(e.name_ko, e.name), 'cat', c.name_ko, 'work', n.work) x
          from award_nom n join award_cat c on c.id = n.cat_id join award_event e on e.id = c.event_id where n.person_id = pid and n.won
        union all
        select jsonb_build_object('year', h.year, 'award', coalesce(h.label_ko, h.label_en), 'cat', null, 'work', h.work) from award_hist h where h.person_id = pid) q), '[]'::jsonb),
    'next', coalesce((select jsonb_agg(jsonb_build_object('award', coalesce(e.name_ko, e.name), 'cat', c.name_ko, 'work', n.work, 'at', e.held_at,
        'mid', (select m.id from pm_market m where m.kind = 'award' and m.ref->>'nom' = n.id::text and m.status = 'open' limit 1)) order by e.held_at)
      from award_nom n join award_cat c on c.id = n.cat_id join award_event e on e.id = c.event_id
      where n.person_id = pid and c.decided_at is null and e.held_at > now()), '[]'::jsonb))
$$;

-- 위키데이터 기록 넣기(Edge Function awards가 부름)
create or replace function award_hist_put(rows jsonb) returns int language sql security definer set search_path = public as $$
  with r as (select (x->>'pid')::bigint pid, x->>'q' q, x->>'ko' ko, x->>'en' en, (x->>'y')::int y, x->>'w' w from jsonb_array_elements(rows) x where x->>'y' is not null)
  , ins as (insert into award_hist(person_id, award_qid, label_ko, label_en, year, work)
    select pid, q, ko, en, y, w from r on conflict (person_id, award_qid, year) do update set label_ko = coalesce(excluded.label_ko, award_hist.label_ko), work = coalesce(excluded.work, award_hist.work) returning 1)
  select count(*)::int from ins
$$;

grant execute on function person_awards(bigint) to anon, authenticated;
grant execute on function award_event_put(text, text, timestamptz, text, text), award_nom_put(bigint, text, jsonb), award_result(bigint, bigint), award_admin() to authenticated;
revoke execute on function award_hist_put(jsonb) from public, anon, authenticated;
grant execute on function award_hist_put(jsonb) to service_role;

-- 촉: 우리 DB 배우가 후보인 부문마다 "받을까?" 예측. 시상식 1시간 전 마감, 결과가 들어오면 정산
do $$
declare d text := pg_get_functiondef('public.pm_generate'::regproc);
  anchor text := '  select count(*) into nvs from pm_market where kind = ''vs'' and status = ''open'' and closes_at > now();';
  add text := $add$
  for r in select n.id nid, n.nominee, n.work, c.id cid, c.name_ko cat, coalesce(e.name_ko, e.name) ev, e.held_at
           from award_nom n join award_cat c on c.id = n.cat_id join award_event e on e.id = c.event_id
           where n.person_id is not null and c.decided_at is null and e.held_at > now() + interval '2 hours' loop
    insert into pm_market(kind, q, la, lb, ref, closes_at, resolve_at)
    values ('award', format('%s, %s %s 받을까?', r.nominee, r.ev, r.cat), '받는다', '못 받는다',
      jsonb_build_object('key', 'award:' || r.nid, 'nom', r.nid, 'cat', r.cid, 'now', r.nominee, 'res', '시상식 결과가 나오면 바로 정산'),
      r.held_at - interval '1 hour', r.held_at + interval '1 day')
    on conflict do nothing;
    if found then n := n + 1; end if;
  end loop;
$add$;
begin
  if position(anchor in d) = 0 then raise exception 'pm_generate anchor missing'; end if;
  execute replace(d, anchor, add || anchor);
end $$;

do $$
declare d text := pg_get_functiondef('public.pm_settle'::regproc);
  a1 text := '             or (pm.kind = ''ev'' and (pm.ref ? ''win'' or pm.resolve_at <= now()))';
  b1 text := '             or (pm.kind = ''ev'' and (pm.ref ? ''win'' or pm.resolve_at <= now()))
             or (pm.kind = ''award'' and exists (select 1 from award_cat c where c.id = (pm.ref->>''cat'')::bigint and c.decided_at is not null))';
  a2 text := '             or (pm.kind not in (''role'',''ev'') and pm.resolve_at <= now())) loop';
  b2 text := '             or (pm.kind not in (''role'',''ev'',''award'') and pm.resolve_at <= now())
             or (pm.kind = ''award'' and pm.resolve_at <= now() - interval ''10 days'')) loop';
  a3 text := '      elsif m.kind = ''nfin'' then';
  b3 text := '      elsif m.kind = ''award'' then
        if not exists (select 1 from award_cat where id = (m.ref->>''cat'')::bigint and decided_at is not null) then ok := false;
        else xa := case when (select won from award_nom where id = (m.ref->>''nom'')::bigint) then 1 else 0 end; xb := 1 - xa; end if;
      elsif m.kind = ''nfin'' then';
begin
  if position(a1 in d) = 0 or position(a2 in d) = 0 or position(a3 in d) = 0 then raise exception 'pm_settle anchor missing'; end if;
  d := replace(d, a1, b1); d := replace(d, a2, b2); d := replace(d, a3, b3);
  execute d;
end $$;
