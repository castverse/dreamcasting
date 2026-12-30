-- 497: 첫 방문에서 작품 두 편과 배우 두 명을 고르면 그에 맞는 배역 덱을 만든다 (12/28, 12/29 David)
-- first_taste: 처음 보여 줄 아주 유명한 작품과 배우. 명단은 app_config first_taste에서 고친다(공개 정보만)
insert into app_config(k, v) values ('first_taste', jsonb_build_object(
  'works', jsonb_build_array('tv:219246','tv:93405','tv:136283','movie:496243','movie:919207','movie:838209','tv:279246','tv:230923','tv:197067','tv:67915','movie:1170608','movie:479718','tv:94796','tv:126485'),
  'actors', jsonb_build_array('아이유','박보검','고윤정','변우석','전지현','공유','김태리','현빈','한효주','손석구','김지원','김우빈','박서준','손예진','이동욱','김유정','수지','마동석','송강호','한지민','정해인')))
on conflict (k) do nothing;

create or replace function public.first_taste(p_lim integer default 12) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with c as (select v from app_config where k = 'first_taste'),
  n as (select greatest(4, least(coalesce(p_lim, 12), 20)) lim),
  tk as materialized (select t.id tid, topic_tmdb_key(t.work) k, t.work->>'poster' img from topics t where t.closed_at is null and t.opens_at <= now() and now() < t.closes_at
      and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false)),
  w as (select i.key, i.title, i.poster, x.o, (select tk.tid from tk where tk.k = i.key order by tk.tid limit 1) tid
    from c, jsonb_array_elements_text(c.v->'works') with ordinality x(key, o) join ip_work i on i.key = x.key where coalesce(i.poster,'') <> ''),
  okp as materialized (select distinct unnest(o.pids) pid from _first_ok_roles() o),
  a as (select distinct on (p.name) p.id, p.name, x.o, exists (select 1 from okp where okp.pid = p.id) ok
    from c, jsonb_array_elements_text(c.v->'actors') with ordinality x(nm, o) join people p on p.name = x.nm and p.merged_into is null and not coalesce(p.blocked, false)
    left join _first_person_fame() f on f.pid = p.id order by p.name, coalesce(f.f, 0) desc, p.id)
  select jsonb_build_object(
    'w', (select coalesce(jsonb_agg(jsonb_build_object('key', q.key, 'tid', q.tid, 'title', q.title, 'img', q.poster) order by q.o), '[]') from (select * from w order by o limit (select lim from n)) q),
    'a', (select coalesce(jsonb_agg(jsonb_build_object('pid', q.id, 'name', q.name) order by q.o), '[]') from (select * from a order by ok desc, o limit (select lim from n)) q))
$$;

-- first_pick4: p_w는 판 id나 작품 key 둘까지, p_a는 배우 둘까지. 고른 것마다 first_deck과 같은 길로 뽑아 번갈아 놓는다.
-- 투표가 열려 있지 않은 작품은 work_near로 비슷한 열린 작품을 잇는다(why 'g'). 돌려주는 줄 모양은 first_deck과 같다.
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
revoke all on function public.first_taste(integer), public.first_pick4(text[], bigint[], bigint[], integer) from public;
grant execute on function public.first_taste(integer), public.first_pick4(text[], bigint[], bigint[], integer) to anon, authenticated, service_role;
