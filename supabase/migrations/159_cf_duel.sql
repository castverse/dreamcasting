-- 12/2 상상 CF 4단계: CF 캐스팅 대결("이 광고, 누가 더 어울려?"). VS 한판의 세 번째 모드(#cf)
-- 광고 종류 하나와 배우 두 명. 배우는 배역 유형 분석(film_type)이 있는 배우 중 그 광고와 결이 맞는 쪽에서 뽑음
-- 결과는 그 쌍의 비율과 광고 종류별 CF 캐스팅 순위. 투표, 화력, 리그 점수에는 쓰지 않음
-- 지우는 작업 없이 추가만 함

create table if not exists public.cf_duel_vote(
  cat_id text not null references public.cf_cat(id),
  pa bigint not null references public.people(id) on delete cascade,
  pb bigint not null references public.people(id) on delete cascade,
  voter text not null,
  user_id uuid references public.profiles(id) on delete cascade,
  pick bigint not null,
  at timestamptz not null default now(),
  primary key(cat_id, pa, pb, voter),
  check (pa < pb), check (pick = pa or pick = pb)
);
create index if not exists cf_duel_vote_cat_idx on public.cf_duel_vote(cat_id, pick);
alter table public.cf_duel_vote enable row level security;

-- 한 배우의 광고 종류 결 점수(배역 유형 비율 기준)
create or replace function public.cf_fit(pid bigint, cat text)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when f.code = any(c.fit_types) then 1 else 0 end)::numeric / nullif(count(*), 0), 0)
  from film_type f, cf_cat c where f.person_id = pid and c.id = cat and f.code ~ '^[WC][LD][MP][GA]$'
$$;

-- 다음 대결 n개: 광고 종류를 고르고, 그 광고와 결이 맞는 배우 상위 12명 중 둘. 이미 고른 쌍은 빼고
create or replace function public.cf_duel_next(dev text default null, n int default 8, cat text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare u uuid := auth.uid(); me text; res jsonb := '[]'::jsonb; c record; a bigint; b bigint; t bigint; tries int := 0;
begin
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  while jsonb_array_length(res) < least(greatest(n, 1), 12) and tries < 40 loop
    tries := tries + 1;
    select id, label, grp into c from cf_cat where not banned and (cat is null or id = cat) order by random() limit 1;
    if c.id is null then exit; end if;
    with pool as (
      select p.id, cf_fit(p.id, c.id) s from people p
      where p.id in (select distinct person_id from film_type where code ~ '^[WC][LD][MP][GA]$')
        and p.tmdb_id is not null and not exists(select 1 from likeness_optout o where o.name = p.name)
    ), top as (select id from pool where s > 0 order by s desc, random() limit 12),
    two as (select id from top order by random() limit 2)
    select min(id), max(id) into a, b from two;
    if a is null or a = b then continue; end if;
    if me is not null and exists(select 1 from cf_duel_vote v where v.cat_id = c.id and v.pa = least(a, b) and v.pb = greatest(a, b) and v.voter = me) then continue; end if;
    if exists(select 1 from jsonb_array_elements(res) x where x->>'cat' = c.id and (x->'a'->>'id')::bigint in (a, b) and (x->'b'->>'id')::bigint in (a, b)) then continue; end if;
    if random() < .5 then t := a; a := b; b := t; end if; -- 왼쪽, 오른쪽 섞기
    res := res || jsonb_build_array(jsonb_build_object('cat', c.id, 'cat_label', c.label, 'grp', c.grp,
      'a', (select jsonb_build_object('id', id, 'name', name, 'tmdb_id', tmdb_id) from people where id = a),
      'b', (select jsonb_build_object('id', id, 'name', name, 'tmdb_id', tmdb_id) from people where id = b)));
  end loop;
  return res;
end $$;

-- 광고 종류별 CF 캐스팅 순위: 대결에서 고른 비율(대결 3번 이상 나온 배우)
create or replace function public.cf_duel_rank(cat text, lim int default 5)
returns jsonb language sql stable security definer set search_path = public as $$
  with app as (
    select pa pid, (pick = pa)::int w from cf_duel_vote where cat_id = cat
    union all select pb, (pick = pb)::int from cf_duel_vote where cat_id = cat
  ), r as (select pid, sum(w) w, count(*) n from app group by pid having count(*) >= 3)
  select coalesce(jsonb_agg(jsonb_build_object('id', r.pid, 'name', p.name, 'w', r.w, 'n', r.n, 'pct', round(r.w * 100.0 / r.n)) order by r.w::numeric / r.n desc, r.n desc), '[]'::jsonb)
  from (select * from r order by w::numeric / n desc, n desc limit least(greatest(lim, 1), 20)) r join people p on p.id = r.pid
$$;

-- 고르기: 같은 쌍은 한 사람이 한 번(다시 고르면 바뀜). 결과는 그 쌍 비율과 순위
create or replace function public.cf_duel_vote(cat text, a bigint, b bigint, pick bigint, dev text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); me text; x bigint := least(a, b); y bigint := greatest(a, b); na int; nb int;
begin
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  if me is null then raise exception '잠시 후 다시 눌러 주세요'; end if;
  if x = y or pick not in (x, y) then raise exception '두 배우 중 한 명을 골라 주세요'; end if;
  if not exists(select 1 from cf_cat where id = cat and not banned) then raise exception '고를 수 없는 광고예요'; end if;
  if not cf_tg_ok('p:' || x) or not cf_tg_ok('p:' || y) then raise exception '고를 수 없는 배우예요'; end if;
  insert into cf_duel_vote(cat_id, pa, pb, voter, user_id, pick) values (cat, x, y, me, u, pick)
    on conflict on constraint cf_duel_vote_pkey do update set pick = excluded.pick, at = now();
  select count(*) filter (where v.pick = a), count(*) filter (where v.pick = b) into na, nb from cf_duel_vote v where v.cat_id = cat and v.pa = x and v.pb = y;
  return jsonb_build_object('a', na, 'b', nb, 'n', na + nb, 'a_pct', round(na * 100.0 / greatest(na + nb, 1)), 'b_pct', round(nb * 100.0 / greatest(na + nb, 1)), 'rank', cf_duel_rank(cat, 5));
end $$;
