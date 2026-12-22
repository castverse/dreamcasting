-- 399(서버에는 395 이름으로 반영, 번호가 겹쳐 파일만 바꿈): 첫 덱을 네 축 모두 고르게(12/22 David), 리포트 분포는 새 점수만, 열린 판 후보 배우의 연기 유형 자동 채우기
-- 1) _first_deck_bal: 입구 순서는 지키면서 배역 유형의 양쪽(다정/냉정, 밝음/그늘, 머리/몸, 지킨다/차지한다)이 고르게,
--    후보 네 명은 네 축에서 서로 가장 다른 묶음. first_deck이 스위치 app_config deck_bal이 켜져 있을 때만 부름(처음엔 끔)
-- 2) dna_dist: 원작 거리와 인지도도 같은 배역 후보와 견준 값으로 바뀌어(bh.sc 2) 옛 값과 섞지 않음
-- 3) rtype_targets: 열린 판 후보 중 유형이 매겨진 작품이 3편 안 되는 배우를 먼저. cron dc-rtype-open 30분마다, 할 일이 없으면 부르지 않음
create or replace function public._first_deck_bal(p_kind text, p_key text, p_done bigint[], p_lim int)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare
  v_lim int := greatest(3, least(coalesce(p_lim, 8), 10));
  v_pid bigint := case when p_kind = 'a' and p_key ~ '^\d+$' then p_key::bigint end;
  v_tmdb text; v_gen jsonb; v_cat text; v_reg text; v_near boolean := false;
  v_pool jsonb; v_pick jsonb; v_out jsonb := '[]'; s int[] := array[0,0,0,0]; v_tids text[] := '{}'; v_cats text[] := '{}'; v_x boolean; v_r int := 0;
begin
  if v_pid is not null and coalesce((select v->'on' = 'true'::jsonb from app_config where app_config.k = 'deck_near'), false) then
    select region into v_reg from people where id = v_pid; v_near := v_reg is not null;
  end if;
  if p_kind = 'w' then select t.work->>'tmdb', t.work->'genres', t.cat into v_tmdb, v_gen, v_cat from topics t where t.id = p_key; end if;

  with o as materialized (
    select r.id rid, r.topic_id tid, r.rtype, r.pos, t.cat, t.work->'genres' gen, t.work->>'tmdb' tmdb, coalesce(t.buzz, 0) buzz
    from roles r join topics t on t.id = r.topic_id
    where r.slot is not null and r.stage in ('dream','rumor') and t.closed_at is null and t.opens_at <= now() and now() < t.closes_at
      and not (r.id = any(coalesce(p_done, '{}')))),
  c0 as materialized (select c.id, c.role_id rid, c.person_id pid from o join candidates c on c.role_id = o.rid where c.in_set and c.person_id is not null),
  ft as materialized (
    select f.person_id pid, avg(case substr(f.code,1,1) when 'W' then 1 else -1 end)::float8 a, avg(case substr(f.code,2,1) when 'L' then 1 else -1 end)::float8 b,
      avg(case substr(f.code,3,1) when 'M' then 1 else -1 end)::float8 c, avg(case substr(f.code,4,1) when 'G' then 1 else -1 end)::float8 d
    from film_type f where f.code is not null and f.person_id in (select pid from c0) group by 1 having count(*) >= 3),
  c1 as materialized (select c0.id, c0.rid, c0.pid, ft.a, ft.b, ft.c, ft.d, p.region = v_reg near,
      row_number() over (partition by c0.rid order by (c0.pid is not distinct from v_pid) desc, (ft.a is null), c0.id) n
    from c0 left join ft on ft.pid = c0.pid left join people p on p.id = c0.pid),
  rs as (select rid, count(*) n, count(a) nf, count(*) filter (where near) * 2 >= count(*) near, bool_or(pid = v_pid) mine from c1 group by 1 having count(*) >= 4),
  -- 배역마다 네 명: 네 축에서 서로 가장 다른 묶음(가장 덜 갈리는 축도 함께 봄). 좋아하는 배우로 시작했으면 그 배우는 꼭 넣음
  q as (
    select x.rid, array[x.id, y.id, z.id, w.id] ids, u.sp,
      row_number() over (partition by x.rid order by u.sp desc, x.id, y.id, z.id, w.id) k
    from c1 x join c1 y on y.rid = x.rid and y.n > x.n join c1 z on z.rid = x.rid and z.n > y.n join c1 w on w.rid = x.rid and w.n > z.n
    join rs on rs.rid = x.rid
    cross join lateral (select sum(least(v, 0.3)) + 2 * min(v) sp from (
        select coalesce(var_pop(e.a), 0) va, coalesce(var_pop(e.b), 0) vb, coalesce(var_pop(e.c), 0) vc, coalesce(var_pop(e.d), 0) vd
        from (values (x.a,x.b,x.c,x.d),(y.a,y.b,y.c,y.d),(z.a,z.b,z.c,z.d),(w.a,w.b,w.c,w.d)) e(a,b,c,d)) m,
      lateral (values (va),(vb),(vc),(vd)) vv(v)) u
    where w.n <= 9 and (not coalesce(rs.mine, false) or x.n = 1)),
  heat as (select r2.topic_id, count(*) n from votes v join roles r2 on r2.id = v.role_id where v.created_at > now() - interval '30 days' group by 1),
  sc as (
    select o.*, q.ids, q.sp, rs.near, rs.nf, coalesce(h.n,0) + o.buzz * 0.2 + (abs(hashtext(o.tid || current_date::text)) % 30) hk,
      case
        when p_kind = 'a' and rs.mine then 'a'
        when p_kind = 'w' and o.tid = p_key then 'w'
        when p_kind = 'w' and v_tmdb is not null and o.tmdb = v_tmdb then 'w2'
        when p_kind = 'w' and o.cat = v_cat and o.gen ?| array(select jsonb_array_elements_text(coalesce(v_gen,'[]'))) then 'g'
        when p_kind = 'r' and o.rtype = p_key then 'r'
        when v_near and rs.near then 'n'
        else 'h' end why
    from o join rs on rs.rid = o.rid join q on q.rid = o.rid and q.k = 1 left join heat h on h.topic_id = o.tid)
  select jsonb_agg(jsonb_build_object('tid', tid, 'rid', rid, 'cat', cat, 'why', why, 'cands', to_jsonb(ids), 'near', near,
      'rt', case when rtype is null then '[0,0,0,0]'::jsonb else jsonb_build_array(case substr(rtype,1,1) when 'W' then 1 else -1 end, case substr(rtype,2,1) when 'L' then 1 else -1 end, case substr(rtype,3,1) when 'M' then 1 else -1 end, case substr(rtype,4,1) when 'G' then 1 else -1 end) end,
      'g', case why when 'a' then 0 when 'w' then 0 when 'r' then 1 when 'w2' then 1 when 'g' then 2 when 'n' then 3 else 4 end,
      'hr', hr, 'pos', pos, 'sp', round(sp::numeric, 3))) into v_pool
  from (select sc.*, percent_rank() over (order by hk) hr from sc) z;

  -- 한 자리씩: 입구 순서(고른 배우, 작품, 배역 먼저)를 지키면서 네 축의 양쪽이 고르게, 후보가 서로 다른 배역을 먼저
  for k in 1..v_lim loop
    v_x := k in (4, 7);
    select e into v_pick from (
      select e, (e->>'g')::int g, e->>'tid' tid, e->>'cat' cat, e->>'why' why, (e->>'hr')::float8 hr, (e->>'sp')::float8 sp, coalesce((e->>'pos')::int, 0) pos,
        (select sum((v#>>'{}')::int * s[i]) from jsonb_array_elements(e->'rt') with ordinality w(v, i)) bal
      from jsonb_array_elements(coalesce(v_pool, '[]')) e) z
    where not (tid = any(v_tids)) or (why = 'w' and (select count(*) from unnest(v_tids) t where t = tid) < 2)
    order by
      -- 탐색 자리는 아직 안 나온 종류(같은 권역 우선), 나머지는 입구 순서. 배역으로 시작하면 같은 결은 앞 여섯 자리에 세 번까지
      case when v_x and v_near and not coalesce((e->>'near')::boolean, false) then 1 else 0 end,
      case when v_x then case when cat = any(v_cats) then 1 else 0 end else case when why = 'r' and v_r >= 3 and k <= 6 then 9 else g end end,
      1.0 * hr * (case when k = 1 then 3 else 1 end) + 1.2 * least(sp, 1.5) - 0.45 * bal - 0.05 * pos desc, e->>'rid' limit 1;
    exit when v_pick is null;
    v_pool := (select jsonb_agg(e) from jsonb_array_elements(v_pool) e where e->>'rid' <> v_pick->>'rid');
    v_tids := v_tids || (v_pick->>'tid'); v_cats := v_cats || (v_pick->>'cat'); if v_pick->>'why' = 'r' then v_r := v_r + 1; end if;
    s := array[s[1] + (v_pick->'rt'->>0)::int, s[2] + (v_pick->'rt'->>1)::int, s[3] + (v_pick->'rt'->>2)::int, s[4] + (v_pick->'rt'->>3)::int];
    v_out := v_out || jsonb_build_array(jsonb_build_object('tid', v_pick->>'tid', 'rid', (v_pick->>'rid')::bigint, 'cat', v_pick->>'cat', 'cands', v_pick->'cands', 'ax', null,
      'why', case when v_x and v_pick->>'why' in ('h','n') then 'x' else v_pick->>'why' end));
  end loop;
  return v_out;
end $function$;

revoke all on function public._first_deck_bal(text, text, bigint[], int) from public, anon, authenticated;

insert into app_config(k, v) values ('deck_bal', '{"on": false}') on conflict (k) do nothing;

-- 지금 서버에 있는 first_deck 본문 맨 앞에 스위치만 넣음(다른 채팅의 수정이 사라지지 않게)
do $do$
declare d text := pg_get_functiondef('public.first_deck'::regproc); n text;
begin
  if d like '%_first_deck_bal%' then return; end if;
  n := regexp_replace(d, E'\nbegin\n', E'\nbegin\n  if coalesce((select v->''on'' = ''true''::jsonb from app_config where k = ''deck_bal''), false) then return public._first_deck_bal(p_kind, p_key, p_done, p_lim); end if;\n');
  if n = d then raise exception 'first_deck 본문을 찾지 못함'; end if;
  execute n;
end $do$;

create or replace function public.dna_dist() returns jsonb language sql stable security definer set search_path to 'public' as $function$
  with r as (
    select d.orig, d.star from dna_result d
    where d.created_at > now() - interval '180 days' and d.orig is not null and d.star is not null and d.bh->>'sc' = '2'
  ), b as (
    select round(greatest(-1, least(1, orig)) * 5) / 5 as x, round(greatest(-1, least(1, star)) * 5) / 5 as y, count(*) c from r group by 1, 2
  )
  select jsonb_build_object('n', (select count(*) from r), 'ax', (select avg(orig) from r), 'ay', (select avg(star) from r),
    'sx', (select coalesce(stddev_samp(orig), 0) from r), 'sy', (select coalesce(stddev_samp(star), 0) from r),
    'bins', coalesce((select jsonb_agg(jsonb_build_array(x, y, c)) from b), '[]'::jsonb))
$function$;

create or replace function public._rtype_open_todo(n int) returns table(id bigint, name text, tmdb_id int) language sql stable security definer set search_path to 'public' as $function$
  select p.id, p.name, p.tmdb_id::int from people p
  where p.tmdb_id is not null
    and p.id in (select c.person_id from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
      where c.in_set and r.slot is not null and r.stage in ('dream','rumor') and t.closed_at is null and t.opens_at <= now() and now() < t.closes_at)
    and (select count(*) from film_type f where f.person_id = p.id and f.code is not null) < 3
    and not exists (select 1 from film_type_run r where r.person_id = p.id and r.at > now() - interval '30 days')
  order by p.id limit greatest(1, least(n, 20))
$function$;
revoke all on function public._rtype_open_todo(int) from public, anon, authenticated;

create or replace function public.rtype_targets(n integer default 5) returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('pid', q.id, 'name', q.name, 'tmdb', q.tmdb_id) order by q.o), '[]'::jsonb) from (
    select z.*, row_number() over () o from (
      select o.id, o.name, o.tmdb_id, 0 g, 0::bigint fans from public._rtype_open_todo($1) o
      union all
      (select p.id, p.name, p.tmdb_id::int, 1, count(f.user_id) fans from people p join fan_follows f on f.person_id = p.id
        left join film_type_run r on r.person_id = p.id
        where p.tmdb_id is not null and (r.at is null or r.at < now() - interval '30 days') and p.id not in (select id from public._rtype_open_todo(20))
        group by p.id order by fans desc limit greatest(1, least($1, 20)))
      order by g, fans desc) z limit greatest(1, least($1, 20))) q
$function$;

select cron.schedule('dc-rtype-open', '17,47 * * * *', $c$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/rtype', headers:=jsonb_build_object('Content-Type','application/json','Authorization',(select substring(command from 'Bearer [A-Za-z0-9._-]+') from cron.job where jobname='dc-kobis-daily'),'x-buddy-key',(select v from ops_secret where k='buddy_wake')), body:='{"batch":8}'::jsonb, timeout_milliseconds:=140000) where exists (select 1 from public._rtype_open_todo(1))$c$);
