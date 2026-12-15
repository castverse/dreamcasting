-- 329 취향 세 개로 시작(12/15 David): 좋아하는 배우 하나, 배역 하나(16유형 대표 배역), 작품(판) 하나로 첫 덱을 개인화
-- seed_deck: 배우가 후보인 열린 배역(a), 고른 판의 배역(w), 고른 배역과 같은 결(rtype)의 다른 판 배역(r)을 섞어 돌려줌. 공개 정보만(T0), 득표 없음
create or replace function public.seed_deck(p_pid int default null, p_rtype text default null, p_tid text default null, p_lim int default 8)
returns table(tid text, rid int, cid int, why text, ord int)
language sql stable security definer set search_path = public as $$
  with mine as (select v.role_id from votes v where v.user_id = auth.uid()),
  o as materialized (
    select r.id, r.topic_id, r.rtype, r.pos from roles r
    where r.slot is not null and r.stage in ('dream','rumor') and role_open(r.id)
      and r.id not in (select role_id from mine)
  ),
  heat as (select r2.topic_id, count(*) n from votes v join roles r2 on r2.id = v.role_id group by 1),
  a as (
    select o.topic_id, o.id rid, c.id cid, 'a'::text why,
           row_number() over (order by coalesce(h.n,0) + (abs(hashtext(o.topic_id || current_date::text)) % 30) desc) k
    from o join candidates c on c.role_id = o.id and c.person_id = p_pid and c.in_set
    left join heat h on h.topic_id = o.topic_id
    where p_pid is not null
  ),
  a1 as (select distinct on (topic_id) * from a order by topic_id, k),
  w as (
    select o.topic_id, o.id rid, null::int cid, 'w'::text why, row_number() over (order by o.pos, o.id) k
    from o where p_tid is not null and o.topic_id = p_tid
  ),
  r as (
    select o.topic_id, o.id rid, null::int cid, 'r'::text why,
           row_number() over (order by coalesce(h.n,0) + (abs(hashtext(o.topic_id || o.id::text || current_date::text)) % 40) desc) k
    from o left join heat h on h.topic_id = o.topic_id
    where p_rtype is not null and o.rtype = p_rtype and o.topic_id is distinct from p_tid
  ),
  r1 as (select distinct on (topic_id) * from r order by topic_id, k),
  allx as (
    select topic_id, rid, cid, why, (row_number() over (order by k)) * 3 - 3 ord from (select * from a1 order by k limit 3) x
    union all
    select topic_id, rid, cid, why, (row_number() over (order by k)) * 3 - 2 ord from (select * from w order by k limit 2) x
    union all
    select topic_id, rid, cid, why, (row_number() over (order by k)) * 3 - 1 ord from (select * from r1 order by k limit 3) x
  ),
  dd as (select distinct on (topic_id) * from allx order by topic_id, ord)
  select topic_id, rid, cid, why, ord::int from dd order by ord limit greatest(1, least(coalesce(p_lim, 8), 10));
$$;
grant execute on function public.seed_deck(int, text, text, int) to anon, authenticated;

-- 취향 세 개를 계정 취향 출처(src 'seed')로: 배역 결 네 축(고른 대표 배역 유형, 0.6 세기), 최애 배우, 좋아하는 작품과 장르
create or replace function public.taste_seed_set(p_pid int default null, p_rtype text default null, p_tid text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d jsonb := '{}'::jsonb; t topics;
begin
  if auth.uid() is null then return jsonb_build_object('login', true); end if;
  if p_rtype ~ '^[WC][LD][MP][GA]$' then
    d := d || jsonb_build_object(
      'wc', case substr(p_rtype,1,1) when 'W' then 0.6 else -0.6 end,
      'ld', case substr(p_rtype,2,1) when 'L' then 0.6 else -0.6 end,
      'mp', case substr(p_rtype,3,1) when 'M' then 0.6 else -0.6 end,
      'ga', case substr(p_rtype,4,1) when 'G' then 0.6 else -0.6 end,
      'rtype', p_rtype);
  end if;
  if p_pid is not null and exists (select 1 from people where id = p_pid) then
    d := d || jsonb_build_object('actors', jsonb_build_array(jsonb_build_object('pid', p_pid)));
  end if;
  if p_tid is not null then
    select * into t from topics where id = p_tid;
    if t.id is not null then
      d := d || jsonb_build_object('works', jsonb_build_array(jsonb_build_object('tid', t.id, 'title', t.title)));
      if jsonb_typeof(t.work->'genres') = 'array' then
        d := d || jsonb_build_object('genres', (select coalesce(jsonb_agg(case when jsonb_typeof(g) = 'string' then g else g->'name' end), '[]'::jsonb) from jsonb_array_elements(t.work->'genres') g));
      end if;
    end if;
  end if;
  if d = '{}'::jsonb then return jsonb_build_object('skip', true); end if;
  insert into user_taste_src(user_id, src, data, status, via, at)
  values (auth.uid(), 'seed', d, 'ok', 'seed3', now())
  on conflict (user_id, src) do update set prev = user_taste_src.data, prev_at = user_taste_src.at, data = excluded.data, status = 'ok', at = now();
  perform taste_recompute(auth.uid());
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.taste_seed_set(int, text, text) from public, anon;
grant execute on function public.taste_seed_set(int, text, text) to authenticated;
