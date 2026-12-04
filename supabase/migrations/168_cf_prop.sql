-- 12/3 상상 CF: 팬이 광고판 후보(광고 종류)를 주관식으로 제안
-- 제안은 그 작품이나 배우 판에만 붙는 cf_cat(tg_only)로 들어가고, 제안한 사람의 표가 바로 들어감
-- 제한: 로그인과 닉네임, 2~12자, 판마다 한 사람 1개, 하루 5개, 판마다 팬 제안 최대 4개, 같은 이름 중복 불가
-- 신고 3건이면 숨김(banned). 다른 판, 1:1 대결, 카테고리 목록에는 섞이지 않음
alter table cf_cat add column if not exists tg_only text, add column if not exists by_user uuid, add column if not exists created_at timestamptz default now();
create table if not exists cf_prop_rep(cat_id text references cf_cat(id) on delete cascade, user_id uuid, at timestamptz default now(), primary key(cat_id, user_id));
alter table cf_prop_rep enable row level security;

create or replace function public.cf_opts(tg text)
 returns text[] language plpgsql stable security definer set search_path to 'public' as $function$
declare ids text[]; codes text[]; gs text[]; fan text[];
begin
  select array_agg(c.id order by c.created_at) into fan from cf_cat c where c.tg_only = cf_opts.tg and not c.banned;
  select array_agg(o.cat_id order by c.ord) into ids from cf_opt o join cf_cat c on c.id = o.cat_id and not c.banned where o.tg = cf_opts.tg;
  if coalesce(array_length(ids, 1), 0) >= 2 then return ids || coalesce(fan, '{}'); end if;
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
    from cf_cat c where not c.banned and c.tg_only is null
  ), top as (select id from sc where s > 0 order by s desc, h limit 5),
  fill as (select id from sc where id not in (select id from top) order by h limit 6)
  select array_agg(id) into ids from (
    select id from top
    union all
    select id from (select id from fill limit greatest(1, 6 - (select count(*) from top))) f
  ) z;
  return ids || coalesce(fan, '{}');
end $function$;

create or replace function public.cf_board(tg text, dev text default null::text)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); me text; ids text[]; tot int; r jsonb;
begin
  if not cf_tg_ok(tg) then return jsonb_build_object('ok', false); end if;
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  ids := cf_opts(tg);
  select count(*) into tot from cf_vote v join cf_cat c on c.id = v.cat_id and not c.banned where v.tg = cf_board.tg;
  select jsonb_build_object('ok', true, 'tg', tg, 'total', tot,
    'mine', (select cat_id from cf_vote v where v.tg = cf_board.tg and v.voter = me),
    'fan_left', greatest(0, 4 - (select count(*) from cf_cat c where c.tg_only = cf_board.tg and not c.banned)),
    'my_prop', (u is not null and exists(select 1 from cf_cat c where c.tg_only = cf_board.tg and c.by_user = u)),
    'opts', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'label', c.label, 'grp', c.grp, 'n', coalesce(n.n, 0),
        'pct', case when tot > 0 then round(coalesce(n.n, 0) * 100.0 / tot) else 0 end,
        'sponsor', o.sponsor_label, 'fan', c.tg_only is not null, 'nick', case when c.tg_only is not null then (select nickname from profiles p where p.id = c.by_user) end,
        'myp', (c.by_user = u)) order by coalesce(n.n, 0) desc, array_position(ids, c.id)), '[]'::jsonb)
      from cf_cat c
      left join (select cat_id, count(*) n from cf_vote v where v.tg = cf_board.tg group by cat_id) n on n.cat_id = c.id
      left join cf_opt o on o.tg = cf_board.tg and o.cat_id = c.id
      where not c.banned and (c.id = any(ids) or n.n > 0) and (c.tg_only is null or c.tg_only = cf_board.tg)),
    'copies', (select coalesce(jsonb_agg(x order by x->>'mine' desc, (x->>'up')::int desc, x->>'at' desc), '[]'::jsonb) from (
        select jsonb_build_object('id', k.id, 'txt', k.txt, 'product', k.product, 'cat', k.cat_id, 'cat_label', c.label, 'up', k.up,
          'nick', p.nickname, 'mine', (k.user_id = u), 'liked', exists(select 1 from cf_copy_up q where q.copy_id = k.id and q.user_id = u), 'at', k.created_at) x
        from cf_copy k join profiles p on p.id = k.user_id left join cf_cat c on c.id = k.cat_id
        where k.tg = cf_board.tg and not k.hidden
        order by (k.user_id = u) desc nulls last, k.up desc, k.created_at desc limit 12) y)
  ) into r;
  return r;
end $function$;

create or replace function public.cf_prop_add(tg text, label text, dev text default null::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); l text := regexp_replace(btrim(coalesce(label, '')), '\s+', ' ', 'g'); nid text; nz text;
begin
  if u is null or not exists(select 1 from profiles where id = u and nickname is not null) then raise exception '로그인 후 닉네임을 정해 주세요'; end if;
  if not cf_tg_ok(tg) then raise exception '없는 작품이나 배우예요'; end if;
  if char_length(l) < 2 or char_length(l) > 12 then raise exception '광고 이름은 2~12자로 써 주세요'; end if;
  if l ~ '(https?:|www\.|\.com|\.kr|@)' then raise exception '주소나 계정은 넣을 수 없어요'; end if;
  nz := lower(regexp_replace(l, '\s', '', 'g'));
  if exists(select 1 from cf_cat c where not c.banned and (c.tg_only is null or c.tg_only = cf_prop_add.tg) and lower(regexp_replace(c.label, '\s', '', 'g')) = nz) then raise exception '이미 있는 광고예요. 목록에서 골라 주세요'; end if;
  if exists(select 1 from cf_cat c where c.tg_only = cf_prop_add.tg and c.by_user = u) then raise exception '이 판에는 광고를 하나만 제안할 수 있어요'; end if;
  if (select count(*) from cf_cat c where c.tg_only = cf_prop_add.tg and not c.banned) >= 4 then raise exception '이 판의 팬 제안 칸이 다 찼어요. 제안된 광고에 표를 주세요'; end if;
  if (select count(*) from cf_cat c where c.by_user = u and c.created_at > now() - interval '1 day') >= 5 then raise exception '오늘은 제안을 충분히 했어요. 내일 다시 해 주세요'; end if;
  nid := 'u' || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  insert into cf_cat(id, label, grp, fit_types, fit_genres, banned, ord, tg_only, by_user) values (nid, l, '팬 제안', '{}', '{}', false, 900, tg, u);
  insert into cf_vote(tg, voter, user_id, cat_id) values (tg, u::text, u, nid)
    on conflict on constraint cf_vote_pkey do update set cat_id = excluded.cat_id, at = now();
  return cf_board(tg, dev);
end $function$;

create or replace function public.cf_prop_report(cat text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); n int;
begin
  if u is null then raise exception '로그인 후 신고할 수 있어요'; end if;
  if not exists(select 1 from cf_cat c where c.id = cat and c.tg_only is not null) then raise exception '팬이 제안한 광고만 신고할 수 있어요'; end if;
  insert into cf_prop_rep(cat_id, user_id) values (cat, u) on conflict do nothing;
  select count(*) into n from cf_prop_rep where cat_id = cat;
  if n >= 3 then update cf_cat set banned = true where id = cat; end if;
  return jsonb_build_object('n', n, 'hidden', n >= 3);
end $function$;

create or replace function public.cf_prop_hide(cat text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); t text;
begin
  select tg_only into t from cf_cat c where c.id = cat and c.by_user = u and c.tg_only is not null;
  if t is null then raise exception '내가 제안한 광고만 지울 수 있어요'; end if;
  update cf_cat set banned = true where id = cat;
  return cf_board(t, null);
end $function$;

create or replace function public.cf_cats()
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'label', label, 'grp', grp) order by ord), '[]'::jsonb) from cf_cat where not banned and tg_only is null
$function$;

grant execute on function public.cf_prop_add(text, text, text), public.cf_prop_report(text), public.cf_prop_hide(text) to anon, authenticated;

-- 1:1 광고 모델 대결과 카피 쓰기에서 팬 제안 광고가 다른 판으로 새지 않게
create or replace function public.cf_duel_next(dev text default null::text, n integer default 8, cat text default null::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); me text; res jsonb := '[]'::jsonb; c record; a bigint; b bigint; t bigint; tries int := 0;
begin
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  while jsonb_array_length(res) < least(greatest(n, 1), 12) and tries < 40 loop
    tries := tries + 1;
    select id, label, grp into c from cf_cat where not banned and tg_only is null and (cat is null or id = cat) order by random() limit 1;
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
    if random() < .5 then t := a; a := b; b := t; end if;
    res := res || jsonb_build_array(jsonb_build_object('cat', c.id, 'cat_label', c.label, 'grp', c.grp,
      'a', (select jsonb_build_object('id', id, 'name', name, 'tmdb_id', tmdb_id) from people where id = a),
      'b', (select jsonb_build_object('id', id, 'name', name, 'tmdb_id', tmdb_id) from people where id = b)));
  end loop;
  return res;
end $function$;

create or replace function public.cf_copy_post(tg text, txt text, product text default null::text, cat text default null::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u uuid := auth.uid(); t text := btrim(coalesce(txt, '')); pr text := nullif(btrim(coalesce(product, '')), '');
begin
  if u is null or not exists(select 1 from profiles where id = u and nickname is not null) then raise exception '로그인 후 닉네임을 정해 주세요'; end if;
  if not cf_tg_ok(tg) then raise exception '없는 작품이나 배우예요'; end if;
  if char_length(t) < 2 or char_length(t) > 30 then raise exception '카피는 2~30자로 써 주세요'; end if;
  if pr is not null and char_length(pr) > 16 then raise exception '상품 이름은 16자까지예요'; end if;
  if cat is not null and not exists(select 1 from cf_cat c where c.id = cat and not c.banned and (c.tg_only is null or c.tg_only = cf_copy_post.tg)) then raise exception '고를 수 없는 광고예요'; end if;
  if (select count(*) from cf_copy k where k.tg = cf_copy_post.tg and k.user_id = u) >= 3 then raise exception '한 작품이나 배우에 카피는 3개까지 쓸 수 있어요'; end if;
  if (select count(*) from cf_copy k where k.user_id = u and k.created_at > now() - interval '1 day') >= 20 then raise exception '오늘은 카피를 충분히 썼어요. 내일 다시 써 주세요'; end if;
  insert into cf_copy(tg, user_id, cat_id, product, txt) values (tg, u, cat, pr, t);
  return cf_board(tg, null);
end $function$;
