-- 499: 첫 방문에서 투표가 없는 작품을 고르면 이어 주는 작품도 널리 알려진 작품과 배우로(12/28 David 기준).
-- 예전(497)은 work_near가 열린 투표 전체에서 골라 오징어 게임이나 기생충을 고르면 일본판(태양의 후예, 도깨비)과 일본 배우가 먼저 나왔음.
-- 되돌리기 supabase/migrations/down/499_first_near.down.sql
create or replace function public._first_near(p_key text, p_skip text[] default '{}') returns text
language sql stable security definer set search_path to 'public' as $$
  with m(a, b) as (values ('Action & Adventure','{액션,모험}'::text[]), ('Sci-Fi & Fantasy','{SF,판타지}'::text[]), ('War & Politics','{전쟁}'::text[])),
  w as (select coalesce((select array_agg(distinct x) from unnest(k.genres) g left join m on m.a = g cross join lateral unnest(coalesce(m.b, array[g])) x), '{}') g, k.lang
      from (select 1) z left join ip_work k on k.key = p_key),
  ok as materialized (select tid, max(f) f from _first_ok_roles() group by tid),
  t as (select t.id, ok.f, (select i.lang from ip_work i where i.key = topic_tmdb_key(t.work)) lang,
      coalesce((select array_agg(distinct x) from jsonb_array_elements_text(case when jsonb_typeof(t.work->'genres') = 'array' then t.work->'genres' else '[]' end) g left join m on m.a = g cross join lateral unnest(coalesce(m.b, array[g])) x), '{}') g
    from ok join topics t on t.id = ok.tid where t.cat not in ('k2jp','k2cn') and not t.id = any(coalesce(p_skip, '{}')))
  select t.id from w, t order by least(2, (select count(*) from unnest(t.g) x where x = any(w.g) and x <> '드라마')) + case when t.lang = w.lang then 1.5 else 0 end desc, t.f desc, t.id limit 1
$$;
revoke all on function public._first_near(text, text[]) from public, anon, authenticated;

create or replace function public.first_pick4(p_w text[] default '{}', p_a bigint[] default '{}', p_done bigint[] default '{}', p_lim integer default 8) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare v_lim int := greatest(3, least(coalesce(p_lim, 8), 10)); q jsonb := '[]'; d jsonb; r jsonb; v_t text; v_near boolean; i int; v_o int := 0;
  v_out jsonb := '[]'; v_done bigint[] := coalesce(p_done, '{}'); v_n int; v_id text; v_k text; v_seen text[] := '{}';
begin
  for i in 1..2 loop
    v_t := left(nullif(btrim(p_w[i]), ''), 60);
    if v_t is not null then
      v_near := false; v_id := null; v_k := null;
      select x.id, x.k into v_id, v_k from (select t.id, topic_tmdb_key(t.work) k, 0 o from topics t where t.id = v_t
        union all select t.id, v_t, 1 from topics t where t.closed_at is null and t.opens_at <= now() and now() < t.closes_at and topic_tmdb_key(t.work) = v_t
            and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false) and t.cat not in ('k2jp','k2cn')) x order by x.o, x.id limit 1;
      -- 고른 작품의 열린 투표가 일본판이나 중국판뿐이면 후보가 널리 알려진 배우가 아니라서 비슷한 유명작으로
      if v_id is null or exists (select 1 from topics t where t.id = v_id and t.cat in ('k2jp','k2cn')) then
        v_t := _first_near(coalesce(v_k, v_t), v_seen); v_near := true;
      else v_t := v_id; end if;
      v_seen := v_seen || coalesce(v_t, '');
      if v_t is not null then
        d := first_deck('w', v_t, p_done, null, 6);
        v_o := v_o + 1;
        select q || coalesce(jsonb_agg(jsonb_build_object('r', case when v_near and e->>'why' = 'w' then e || '{"why":"g"}' else e end,
          's', case when e->>'why' in ('w','w2') then 0 else 100 + case when e->>'why' = 'g' then 0 else 100 end end + n * 10 + v_o)), '[]') into q from jsonb_array_elements(d) with ordinality z(e, n);
      end if;
    end if;
    if p_a[i] is not null then
      d := first_deck('a', p_a[i]::text, p_done, null, 6);
      v_o := v_o + 1;
      select q || coalesce(jsonb_agg(jsonb_build_object('r', e, 's', case when e->>'why' = 'a' then 0 else 100 + case when e->>'why' = 'n' then 50 else 100 end end + n * 10 + v_o)), '[]') into q from jsonb_array_elements(d) with ordinality z(e, n);
    end if;
  end loop;
  if jsonb_array_length(q) = 0 then return first_deck('h', null, p_done, null, v_lim); end if;
  for r in select e->'r' from jsonb_array_elements(q) e order by (e->>'s')::int loop
    exit when jsonb_array_length(v_out) >= v_lim;
    continue when (r->>'rid')::bigint = any(v_done);
    select count(*) into v_n from jsonb_array_elements(v_out) x where x->>'tid' = r->>'tid';
    continue when v_n >= 2;
    v_out := v_out || jsonb_build_array(r); v_done := v_done || (r->>'rid')::bigint;
  end loop;
  if jsonb_array_length(v_out) < v_lim then
    v_out := v_out || first_deck('h', null, v_done, null, greatest(3, v_lim - jsonb_array_length(v_out)));
  end if;
  return v_out;
end $$;
