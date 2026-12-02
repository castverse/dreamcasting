-- 12/2 상상 CF 매칭 고도화와 PPL
-- 1) 보기마다 "왜 이 광고인지" 한 줄(why). 작품과 배우 현황(장르, 줄거리, 대표 배역)을 보고 Edge Function cfgen이 골라 넣음(src 'ai'). 운영자 보기(src 'op')가 있으면 그것이 우선
-- 2) 작품 PPL: 대상 'wp:movie:123'(작품 속 간접광고로 딱인 것). 광고 종류 사전에 PPL용 소품 추가
-- 지우는 작업 없이 추가만 함

alter table public.cf_opt add column if not exists why text check (why is null or char_length(why) <= 40);
alter table public.cf_opt add column if not exists src text not null default 'op';
alter table public.cf_cat add column if not exists ppl boolean not null default false;

insert into public.cf_cat(id, label, grp, fit_types, fit_genres, banned, ord, ppl) values
 ('sandwich','샌드위치 가게','먹거리','{}','{로맨스,판타지}',false,22,true),
 ('cafe','커피 전문점','먹거리','{}','{로맨스,드라마}',false,23,true),
 ('lunchbox','편의점 도시락','먹거리','{}','{드라마,코미디}',false,24,true),
 ('ginseng','홍삼','먹거리','{}','{역사,드라마}',false,25,true),
 ('earbuds','무선 이어폰','생활','{}','{로맨스,SF}',false,69,true),
 ('laptop','노트북','생활','{}','{드라마,스릴러}',false,70,true),
 ('massage','안마의자','생활','{}','{가족,코미디}',false,71,true),
 ('fridge','김치냉장고','생활','{}','{가족,드라마}',false,72,true),
 ('kickboard','전동 킥보드','생활','{}','{코미디,액션}',false,73,true),
 ('lipstick','립스틱','뷰티','{}','{로맨스}',false,34,true),
 ('bag','명품 가방','패션','{}','{로맨스,드라마}',false,45,true),
 ('ring','커플링','패션','{}','{로맨스}',false,46,true)
on conflict (id) do update set label = excluded.label, grp = excluded.grp, fit_genres = excluded.fit_genres, ord = excluded.ord, ppl = excluded.ppl;
-- 기존 종류 중 PPL로도 자연스러운 것
update public.cf_cat set ppl = true where id in ('coffee','cancoffee','ramen','chicken','ionic','energy','water','snack','icecream','delivery','vitamin','sunscreen','cosmetic','perfume','shampoo','outdoor','watch','suit','sneakers','glasses','phone','car','ev','appliance','bed','bank','doorlock','travel','mgame','sanitizer');

-- 대상: 작품 PPL 'wp:' 추가
create or replace function public.cf_tg_ok(tg text)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when tg ~ '^wp?:(movie|tv):[0-9]{1,9}$' then exists(select 1 from work w where w.media = split_part(tg, ':', 2) and w.tmdb_id = split_part(tg, ':', 3)::int)
    when tg ~ '^p:[0-9]{1,12}$' then exists(select 1 from people p where p.id = substr(tg, 3)::bigint and not exists(select 1 from likeness_optout o where o.name = p.name))
    else false end
$$;

-- 보기: 운영자(op) 2개 이상이면 그것, 아니면 AI(ai) 2개 이상이면 그것, 아니면 규칙으로 자동. PPL은 ppl 종류만
create or replace function public.cf_opts(tg text)
returns text[] language plpgsql stable security definer set search_path = public as $$
declare ids text[]; codes text[]; gs text[]; isppl boolean := tg like 'wp:%';
begin
  select array_agg(o.cat_id order by c.ord) into ids from cf_opt o join cf_cat c on c.id = o.cat_id and not c.banned where o.tg = cf_opts.tg and o.src = 'op';
  if coalesce(array_length(ids, 1), 0) >= 2 then return ids; end if;
  select array_agg(o.cat_id order by o.created_at, c.ord) into ids from cf_opt o join cf_cat c on c.id = o.cat_id and not c.banned where o.tg = cf_opts.tg and o.src = 'ai';
  if coalesce(array_length(ids, 1), 0) >= 2 then return ids; end if;
  if tg like 'p:%' then
    select array_agg(code order by n desc) into codes from (select code, count(*) n from film_type where person_id = substr(tg, 3)::bigint and code ~ '^[WC][LD][MP][GA]$' group by code order by 2 desc limit 4) x;
  else
    select genres into gs from work w where w.media = split_part(tg, ':', 2) and w.tmdb_id = split_part(tg, ':', 3)::int limit 1;
  end if;
  with sc as (
    select c.id, c.ord,
      coalesce((select sum(5 - array_position(codes, t)) from unnest(c.fit_types) t where t = any(coalesce(codes, '{}'))), 0)
      + coalesce((select count(*) * 2 from unnest(c.fit_genres) g where g = any(coalesce(gs, '{}'))), 0) as s,
      md5(tg || c.id) as h
    from cf_cat c where not c.banned and (not isppl or c.ppl)
  ), top as (select id from sc where s > 0 order by s desc, h limit 5),
  fill as (select id from sc where id not in (select id from top) order by h limit 6)
  select array_agg(id) into ids from (
    select id from top
    union all
    select id from (select id from fill limit greatest(1, 6 - (select count(*) from top))) f
  ) z;
  return ids;
end $$;

-- 결과판: 보기마다 why 추가
create or replace function public.cf_board(tg text, dev text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); me text; ids text[]; tot int; r jsonb;
begin
  if not cf_tg_ok(tg) then return jsonb_build_object('ok', false); end if;
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  ids := cf_opts(tg);
  select count(*) into tot from cf_vote v where v.tg = cf_board.tg;
  select jsonb_build_object('ok', true, 'tg', tg, 'total', tot,
    'ai', exists(select 1 from cf_opt o where o.tg = cf_board.tg),
    'mine', (select cat_id from cf_vote v where v.tg = cf_board.tg and v.voter = me),
    'opts', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'label', c.label, 'grp', c.grp, 'n', coalesce(n.n, 0),
        'pct', case when tot > 0 then round(coalesce(n.n, 0) * 100.0 / tot) else 0 end,
        'why', o.why, 'sponsor', o.sponsor_label) order by coalesce(n.n, 0) desc, array_position(ids, c.id)), '[]'::jsonb)
      from cf_cat c
      left join (select cat_id, count(*) n from cf_vote v where v.tg = cf_board.tg group by cat_id) n on n.cat_id = c.id
      left join cf_opt o on o.tg = cf_board.tg and o.cat_id = c.id
      where c.id = any(ids) or n.n > 0),
    'copies', (select coalesce(jsonb_agg(x order by x->>'mine' desc, (x->>'up')::int desc, x->>'at' desc), '[]'::jsonb) from (
        select jsonb_build_object('id', k.id, 'txt', k.txt, 'product', k.product, 'cat', k.cat_id, 'cat_label', c.label, 'up', k.up,
          'nick', p.nickname, 'mine', (k.user_id = u), 'liked', exists(select 1 from cf_copy_up q where q.copy_id = k.id and q.user_id = u), 'at', k.created_at) x
        from cf_copy k join profiles p on p.id = k.user_id left join cf_cat c on c.id = k.cat_id
        where k.tg = cf_board.tg and not k.hidden
        order by (k.user_id = u) desc nulls last, k.up desc, k.created_at desc limit 12) y)
  ) into r;
  return r;
end $$;

-- 배너: wp도 작품 이름으로
create or replace function public.cf_banner(lim int default 6, minv int default 10)
returns jsonb language sql stable security definer set search_path = public as $$
  with t as (
    select v.tg, count(*) n from cf_vote v group by v.tg having count(*) >= greatest(1, minv)
  ), top as (
    select distinct on (v.tg) v.tg, v.cat_id, count(*) n from cf_vote v join t on t.tg = v.tg group by v.tg, v.cat_id order by v.tg, count(*) desc, v.cat_id
  )
  select coalesce(jsonb_agg(x order by (x->>'total')::int desc), '[]'::jsonb) from (
    select jsonb_build_object('tg', t.tg, 'total', t.n,
      'kind', case when t.tg like 'wp:%' then 'wp' else left(t.tg, 1) end,
      'label', case when t.tg like 'p:%' then (select name from people where id = substr(t.tg, 3)::bigint) else (select title from work w where w.media = split_part(t.tg, ':', 2) and w.tmdb_id = split_part(t.tg, ':', 3)::int limit 1) end,
      'tmdb', case when t.tg like 'p:%' then (select tmdb_id from people where id = substr(t.tg, 3)::bigint) else split_part(t.tg, ':', 3)::int end,
      'cat', top.cat_id, 'cat_label', c.label, 'pct', round(top.n * 100.0 / t.n),
      'copy', (select jsonb_build_object('txt', k.txt, 'product', k.product, 'nick', p.nickname) from cf_copy k join profiles p on p.id = k.user_id where k.tg = t.tg and not k.hidden order by k.up desc, k.created_at limit 1)) x
    from t join top on top.tg = t.tg join cf_cat c on c.id = top.cat_id
    where cf_tg_ok(t.tg)
    order by t.n desc limit least(greatest(lim, 1), 20)
  ) y
$$;

-- cfgen이 저장: 운영자 보기가 없는 대상만, AI 보기를 통째로 바꿈. service_role 전용
create or replace function public.cf_opt_ai_put(tg text, rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; x jsonb;
begin
  if not cf_tg_ok(tg) then return 0; end if;
  if exists(select 1 from cf_opt o where o.tg = cf_opt_ai_put.tg and o.src = 'op') then return 0; end if;
  delete from cf_opt o where o.tg = cf_opt_ai_put.tg and o.src = 'ai';
  for x in select * from jsonb_array_elements(rows) loop
    if exists(select 1 from cf_cat c where c.id = x->>'id' and not c.banned and (cf_opt_ai_put.tg not like 'wp:%' or c.ppl)) then
      insert into cf_opt(tg, cat_id, why, src) values (cf_opt_ai_put.tg, x->>'id', left(nullif(btrim(x->>'why'), ''), 40), 'ai') on conflict on constraint cf_opt_pkey do nothing;
      get diagnostics n = row_count;
    end if;
  end loop;
  return (select count(*) from cf_opt o where o.tg = cf_opt_ai_put.tg and o.src = 'ai');
end $$;
revoke execute on function public.cf_opt_ai_put(text, jsonb) from public, anon, authenticated;

-- cfgen 대상: 보기가 아직 없는 배우(배역 유형 분석 있음)와 열린 판 작품
create or replace function public.cf_gen_targets(n int default 10)
returns jsonb language sql stable security definer set search_path = public as $$
  with w as (
    select distinct (case when t.work->>'kind' = '영화' or t.work->>'media' = 'movie' then 'movie' else 'tv' end) m, (t.work->>'tmdb_id')::int id
    from topics t where t.work ? 'tmdb_id' and (t.work->>'tmdb_id') ~ '^[0-9]+$'
  ), c as (
    select 'w:' || m || ':' || id tg from w union all select 'wp:' || m || ':' || id from w
    union all select 'p:' || person_id from (select distinct person_id from film_type) f
  )
  select coalesce(jsonb_agg(tg), '[]'::jsonb) from (
    select tg from c where cf_tg_ok(tg) and not exists(select 1 from cf_opt o where o.tg = c.tg) limit least(greatest(n, 1), 40)
  ) z
$$;
revoke execute on function public.cf_gen_targets(int) from public, anon, authenticated;
