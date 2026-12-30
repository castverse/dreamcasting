-- 497의 first_pick4로 되돌림
create or replace function public.first_pick4(p_w text[] default '{}', p_a bigint[] default '{}', p_done bigint[] default '{}', p_lim integer default 8) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare v_lim int := greatest(3, least(coalesce(p_lim, 8), 10)); q jsonb := '[]'; d jsonb; r jsonb; v_t text; v_near boolean; i int; v_o int := 0;
  v_out jsonb := '[]'; v_done bigint[] := coalesce(p_done, '{}'); v_n int;
begin
  for i in 1..2 loop
    v_t := left(nullif(btrim(p_w[i]), ''), 60);
    if v_t is not null then
      v_near := false;
      if not exists (select 1 from topics t where t.id = v_t) then
        v_t := coalesce((select t.id from topics t where t.closed_at is null and t.opens_at <= now() and now() < t.closes_at and topic_tmdb_key(t.work) = v_t
            and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false) order by t.id limit 1), null);
        if v_t is null then v_t := work_near(left(btrim(p_w[i]), 60)); v_near := true; end if;
      end if;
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
drop function if exists public._first_near(text, text[]);
