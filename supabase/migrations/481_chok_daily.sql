-- 12/28 David "왜 열린 촉이 없어?": 화제성 촉과 유튜브 촉이 매일 새로 열리게
-- 원인: 새 촉을 여는 개수 제한이 "마감됐지만 결과를 기다리는 촉"까지 세어, 며칠 열고 나면 결과가 나올 때까지 6~7일을 쉬었음
create table if not exists backup.fndefs_20261228 as
  select p.proname, pg_get_functiondef(p.oid) def, now() at from pg_proc p join pg_namespace s on s.oid = p.pronamespace
  where s.nspname = 'public' and p.proname in ('pm_generate', 'hype_daily', 'health_check');
revoke all on backup.fndefs_20261228 from public, anon, authenticated;

-- 하루에 화제성 3개, 유튜브 2개(한국 날짜). 모두 이틀 동안 열려 있어 늘 이틀 치가 겹침
create or replace function public.pm_gen_daily()
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare d date := (now() at time zone 'Asia/Seoul')::date; d0 timestamptz := d::timestamp at time zone 'Asia/Seoul'; n int := 0; want int; r record;
begin
  -- 여러 사람이 동시에 촉 화면을 열어도 한 번만 만듦
  if not pg_try_advisory_xact_lock(hashtext('pm_gen_daily')) then return 0; end if;

  -- 화제성: 7일 뒤 지수 대결. 결과를 기다리는 촉에 나온 배우, 세상을 떠난 배우, 미성년, 동명이인(사진이 이름 기준)은 뺌
  select 3 - count(*) into want from pm_market where kind = 'hx' and created_at >= d0;
  if want > 0 then
    for r in with busy as (select x.id from pm_market m cross join lateral (values ((m.ref->>'pa')::bigint), ((m.ref->>'pb')::bigint)) x(id) where m.kind = 'hx' and m.status = 'open'),
        c as (select p.id pid, h.idx, p.name, row_number() over (order by h.idx desc, p.id) rn
          from hype_day h join people p on p.id = h.ref::bigint
          where h.kind = 'p' and h.day = d and h.parts ? 'news' and h.parts ? 'tmdb' and h.idx between 35 and 98
            and p.died is null and not coalesce(p.blocked, false) and p.merged_into is null and (p.birth is null or p.birth <= d - interval '19 years')
            and p.id not in (select id from busy) and not _name_amb(p.name)
            and (p.id in (select person_id from film_type) or p.id in (select person_id from candidates where in_set and person_id is not null)))
        select a.pid pa, b.pid pb, a.name na, b.name nb, a.idx ia, b.idx ib from c a join c b on b.rn = a.rn + 1 and a.rn % 2 = 1
        where a.idx - b.idx <= 4 order by random() limit want loop
      insert into pm_market(kind, q, la, lb, ref, closes_at, resolve_at)
      values ('hx', '7일 뒤 화제성 지수, 누가 더 높을까?', regexp_replace(r.na, '\s*\(.*\)$', ''), regexp_replace(r.nb, '\s*\(.*\)$', ''),
        jsonb_build_object('key', 'hx:' || d || ':' || least(r.pa, r.pb) || ':' || greatest(r.pa, r.pb), 'pa', r.pa, 'pb', r.pb, 'day', d + 7, 'now', jsonb_build_array(r.ia, r.ib)),
        (d + 2)::timestamp at time zone 'Asia/Seoul', (d + 8)::timestamp at time zone 'Asia/Seoul')
      on conflict do nothing;
      if found then n := n + 1; end if;
    end loop;
  end if;

  -- 유튜브: 30일 조회수 대결. 제목으로 영상을 찾으므로 짧고 흔한 제목(감기, 터널, 24)과 한글이 없는 제목은 뺌
  select 2 - count(*) into want from pm_market where kind = 'yt' and created_at >= d0;
  if want > 0 then
    for r in with busy as (select x.k from pm_market m cross join lateral (values (m.ref->>'ka'), (m.ref->>'kb')) x(k) where m.kind = 'yt' and m.status = 'open'),
        y as (select s.key, s.views30, w.title, w.poster, row_number() over (order by s.views30 desc, s.key) rn from yt_signal s join ip_work w on w.key = s.key
          where s.at > now() - interval '3 days' and s.views30 >= 100000 and s.key not in (select k from busy)
            and w.title ~ '[가-힣]' and char_length(regexp_replace(w.title, '[^가-힣A-Za-z0-9]', '', 'g')) >= 4)
        select a.key ka, b.key kb, a.title ta, b.title tb, a.poster pa, b.poster pb, a.views30 va, b.views30 vb from y a join y b on b.rn = a.rn + 1 and a.rn % 2 = 1
        where b.views30 >= a.views30 * 0.7 order by random() limit want loop
      insert into pm_market(kind, q, la, lb, ia, ib, ref, closes_at, resolve_at)
      values ('yt', '일주일 뒤 유튜브 30일 조회수, 어느 작품이 더 많을까?', r.ta, r.tb,
        case when r.pa is not null then 'https://image.tmdb.org/t/p/w500' || r.pa end, case when r.pb is not null then 'https://image.tmdb.org/t/p/w500' || r.pb end,
        jsonb_build_object('key', 'yt:' || d || ':' || r.ka || ':' || r.kb, 'ka', r.ka, 'kb', r.kb, 'now', jsonb_build_array(r.va, r.vb)),
        (d + 2)::timestamp at time zone 'Asia/Seoul', (d + 8)::timestamp at time zone 'Asia/Seoul')
      on conflict do nothing;
      if found then n := n + 1; end if;
    end loop;
  end if;
  return n;
end $function$;
revoke all on function public.pm_gen_daily() from public, anon, authenticated;

do $x$
declare s text; a int; b int;
begin
  -- pm_generate: 유튜브 칸을 pm_gen_daily 호출로 바꿈
  s := pg_get_functiondef('public.pm_generate'::regproc);
  a := position('  -- 작품 유튜브 화제성' in s); b := position('  for r in select n.id nid' in s);
  if a = 0 or b <= a then raise exception 'pm_generate가 예상과 다름'; end if;
  execute left(s, a - 1) || E'  -- 화제성(hx), 유튜브(yt) 촉은 매일 정해진 수만큼(481)\n  n := n + pm_gen_daily();\n\n' || substr(s, b);
  -- hype_daily: 지수 계산만 하고 촉은 만들지 않음
  s := pg_get_functiondef('public.hype_daily'::regproc);
  a := position('  if (select count(*) from pm_market where kind = ''hx''' in s); b := position('  return n;' in s);
  if a = 0 or b <= a then raise exception 'hype_daily가 예상과 다름'; end if;
  execute left(s, a - 1) || substr(s, b);
  -- health_check: 보이는 촉이 3개보다 적으면 매일 점검에서 관리자에게 알림
  s := pg_get_functiondef('public.health_check'::regproc);
  a := position('  if jsonb_array_length(bad) > 0 and not exists' in s);
  if a = 0 then raise exception 'health_check가 예상과 다름'; end if;
  execute left(s, a - 1) || $h$  select to_jsonb(count(*)) into st from pm_market where status = 'open' and closes_at > now() and kind <> 'role';
  if st::text::int < 3 then
    insert into health_log(fn, err) values ('chok:open', '열린 촉 ' || st::text || '개');
    bad := bad || jsonb_build_object('fn', 'chok:open', 'err', '열린 촉 ' || st::text || '개');
  end if;
$h$ || substr(s, a);
end $x$;
