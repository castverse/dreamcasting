-- 12/26 David: 내 최애 다섯 화면(지금, 상상, 함께, 깊이, 간직). 최애가 배우든 작품이든 같은 순서
-- 판이 없는 작품도 놀 수 있게 판(topics)이 아니라 출연 기록에서 배역을 가져옴
create table if not exists fan_role (key text not null, rp bigint not null, pid bigint, name text not null, ch text not null, ord int not null,
  gender smallint, age int, votes int not null default 0, title text not null, year int, poster text, lang text, region text, primary key (key, rp));
create index if not exists fan_role_rp on fan_role (rp);
create index if not exists fan_role_pid on fan_role (pid);
create index if not exists fan_role_v on fan_role (gender, votes desc) where ord <= 2;
alter table fan_role enable row level security;
revoke all on fan_role from anon, authenticated;

create table if not exists fan_cast (id bigint generated always as identity primary key, user_id uuid references auth.users(id) on delete cascade, sid text,
  m text not null check (m in ('a','w')), key text not null, rp bigint not null, pid bigint not null, ok boolean not null default true, at timestamptz not null default now());
create unique index if not exists fan_cast_a on fan_cast (coalesce(user_id::text, 's:' || sid), key, rp, pid) where m = 'a';
create unique index if not exists fan_cast_w on fan_cast (coalesce(user_id::text, 's:' || sid), key, rp) where m = 'w';
create index if not exists fan_cast_pid on fan_cast (pid, at desc);
create index if not exists fan_cast_key on fan_cast (key, at desc);
create index if not exists fan_cast_sid on fan_cast (sid) where user_id is null;
create index if not exists fan_cast_uid on fan_cast (user_id);
alter table fan_cast enable row level security;
revoke all on fan_cast from anon, authenticated;

create table if not exists fan_like (user_id uuid references auth.users(id) on delete cascade, sid text, key text not null, rp bigint not null, v text not null check (v in ('ch','act','duo')), at timestamptz not null default now());
create unique index if not exists fan_like_u on fan_like (coalesce(user_id::text, 's:' || sid), key, rp);
create index if not exists fan_like_sid on fan_like (sid) where user_id is null;
create index if not exists fan_like_uid on fan_like (user_id);
alter table fan_like enable row level security;
revoke all on fan_like from anon, authenticated;

-- 배역 목록 채우기: 배우 필모(한글 배역명) 먼저, 없는 배역은 출연진 표 + 한글 배역명 캐시
create or replace function fan_role_fill() returns int language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  with w as (
    select p.id pid, p.tmdb_id, p.name, p.gender, p.region, extract(year from p.birth)::int b,
      case when x->>'type' = '영화' then 'movie:' else 'tv:' end || (x->>'id') key, btrim(x->>'ch') ch, coalesce((x->>'votes')::int, 0) votes,
      x->>'title' title, nullif(substring(x->>'year' from '^\d{4}'), '')::int y, x->>'poster' poster, x->>'ol' ol
    from people p cross join lateral jsonb_array_elements(case when jsonb_typeof(p.profile->'works') = 'array' then p.profile->'works' else '[]' end) x
    where p.merged_into is null and p.tmdb_id is not null and not coalesce(p.blocked, false) and x->>'nf' is null),
  a as (
    select distinct on (w.key, w.tmdb_id) w.*, ic.ord, iw.title it, iw.poster ip, iw.lang il
    from w join ip_work iw on iw.key = w.key join ip_cast ic on ic.key = w.key and ic.tmdb_person = w.tmdb_id
    order by w.key, w.tmdb_id, ic.ord),
  wv as (select key, max(votes) votes from a group by 1),
  c as (
    select key, tmdb_id rp, pid, name, ch, ord, gender, y - b age, votes, coalesce(it, title) title, y, coalesce(ip, poster) poster, coalesce(ol, il) lang, region from a
    union all
    select ic.key, ic.tmdb_person, p.id, coalesce(p.name, ic.name), btrim(k.url), ic.ord, coalesce(p.gender, ic.gender)::smallint, iw.year - extract(year from p.birth)::int, wv.votes, iw.title, iw.year, iw.poster, iw.lang, p.region
    from ip_cast ic join ip_work iw on iw.key = ic.key left join wv on wv.key = ic.key
      join tmdb_cache k on k.k = 'chko:' || case when ic.key like 'movie:%' then '영화' else '드라마' end || ':' || split_part(ic.key, ':', 2) || ':' || left(ic.character, 60)
      left join lateral (select * from people q where q.tmdb_id = ic.tmdb_person and q.merged_into is null limit 1) p on true
    where iw.lang = 'ko' and ic.ord <= 14 and not coalesce(p.blocked, false) and not exists (select 1 from a where a.key = ic.key and a.tmdb_id = ic.tmdb_person)
    union all
    select ic.key, ic.tmdb_person, p.id, coalesce(p.name, ic.name), btrim(ic.character) || coalesce(' (' || nullif(btrim(k.url), '') || ')', ''), ic.ord, coalesce(p.gender, ic.gender)::smallint, iw.year - extract(year from p.birth)::int, wv.votes, iw.title, iw.year, iw.poster, iw.lang, p.region
    from ip_cast ic join ip_work iw on iw.key = ic.key left join wv on wv.key = ic.key
      left join tmdb_cache k on k.k = 'chrd:' || case when ic.key like 'movie:%' then '영화' else '드라마' end || ':' || split_part(ic.key, ':', 2) || ':' || left(ic.character, 60)
      left join lateral (select * from people q where q.tmdb_id = ic.tmdb_person and q.merged_into is null limit 1) p on true
    where iw.lang <> 'ko' and ic.ord <= 7 and not coalesce(p.blocked, false) and not exists (select 1 from a where a.key = ic.key and a.tmdb_id = ic.tmdb_person)),
  z as (select distinct on (key, rp) * from c
    where ch <> '' and ch !~* '(self|himself|herself|narrator|voice|목소리|해설|내레이|본인)' and ord <= 30 and title is not null
      and (lang <> 'ko' or ch ~ '[가-힣]') and name is not null order by key, rp, ord)
  insert into fan_role(key, rp, pid, name, ch, ord, gender, age, votes, title, year, poster, lang, region)
    select key, rp, pid, name, ch, ord, gender, age, coalesce(votes, 0), title, y, regexp_replace(poster, '^https?://image\.tmdb\.org/t/p/[^/]+', ''), lang, region from z
  on conflict (key, rp) do update set pid = excluded.pid, name = excluded.name, ch = excluded.ch, ord = excluded.ord, gender = excluded.gender, age = excluded.age,
    votes = excluded.votes, title = excluded.title, year = excluded.year, poster = excluded.poster, lang = excluded.lang, region = excluded.region;
  get diagnostics n = row_count; return n;
end $f$;
revoke all on function fan_role_fill() from public, anon, authenticated;

create or replace function _fan_hidden(p_pid bigint) returns boolean language sql stable security definer set search_path to 'public' as $f$
  select exists(select 1 from people p where p.id = p_pid and (coalesce(p.blocked, false) or p.merged_into is not null)) or exists(select 1 from person_screen s where s.person_id = p_pid and s.status = 'hidden')
$f$;
revoke all on function _fan_hidden(bigint) from public, anon, authenticated;

create or replace function _fan_rj(f fan_role) returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('key', f.key, 'rp', f.rp, 'op', f.pid, 'o', f.name, 'ch', f.ch, 'ord', f.ord, 't', f.title, 'y', f.year, 'po', f.poster,
    'pic', (select r.url from role_pic r where r.k = _role_key(f.key, f.title, f.ch) and coalesce(r.ok, true) limit 1))
$f$;
revoke all on function _fan_rj(fan_role) from public, anon, authenticated;

create or replace function _fan_key(p_ref text) returns text language sql stable security definer set search_path to 'public' as $f$
  select case when p_ref ~ '^(tv|movie):[0-9]+$' then p_ref else (select topic_tmdb_key(work) from topics where id = p_ref) end
$f$;
revoke all on function _fan_key(text) from public, anon, authenticated;

-- 최애 한 명(배우) 또는 한 편(작품)의 다섯 화면. 소식은 화면이 news_feed로 따로 받음
create or replace function fan_home(p_k text, p_ref text, p_sid text default null) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare uid uuid := auth.uid(); s text := case when p_sid ~ '^[A-Za-z0-9_-]{6,64}$' then p_sid end; d text := ((now() at time zone 'Asia/Seoul')::date)::text;
  p people; k text; w ip_work; ty int := extract(year from now())::int; gn text[]; ko boolean;
begin
  if p_k = 'a' then
    if p_ref !~ '^[0-9]{1,15}$' then return null; end if;
    select * into p from people where id = p_ref::bigint; if p.merged_into is not null then select * into p from people where id = p.merged_into; end if;
    if p.id is null or _fan_hidden(p.id) then return null; end if;
    ko := coalesce(p.region, 'kr') = 'kr';
    select array_agg(g) into gn from (select g from fan_role f join ip_work iw on iw.key = f.key cross join unnest(iw.genres) g where f.pid = p.id and f.ord <= 3 and g <> '드라마' group by g order by count(*) desc limit 3) q;
    return jsonb_build_object('k', 'a', 'ref', p.id::text, 'label', p.name, 'died', p.died is not null, 'who', jsonb_build_array(p.name),
      'today', case when p.died is not null then '[]'::jsonb else (select coalesce(jsonb_agg(_fan_rj(y) order by sc desc), '[]') from (
        select x as y, sc from (
          select f as x, f.title, ln(1 + f.votes) * 3 + case when iw.genres && gn then 4 else 0 end - f.ord * 1.5 - abs(f.age - (ty - extract(year from p.birth)::int)) * 0.4 + abs(hashtext(coalesce(uid::text, s, '') || d || f.key || f.rp)) % 14 sc,
            row_number() over (partition by f.key order by abs(hashtext(d || f.rp))) rn
          from fan_role f join ip_work iw on iw.key = f.key
          where f.ord <= 3 and f.gender = p.gender and f.votes >= case when ko then 25 else 1500 end and (f.lang = 'ko') = ko and f.age is not null and p.birth is not null
            and abs(f.age - (ty - extract(year from p.birth)::int)) <= 12 and (f.age >= 19 or ty - extract(year from p.birth)::int < 24)
            and f.rp <> coalesce(p.tmdb_id, 0) and not exists (select 1 from ip_cast i where i.key = f.key and i.tmdb_person = p.tmdb_id)
            and not (iw.genres && array['애니메이션', '도감 숨김', '다큐멘터리']) and f.title <> '은교'
            and not exists (select 1 from fan_cast c where c.m = 'a' and c.pid = p.id and c.key = f.key and c.rp = f.rp and ((uid is not null and c.user_id = uid) or (c.user_id is null and c.sid = s)))) q
        where rn = 1 order by sc desc limit 5) q2) end,
      'others', (select coalesce(jsonb_agg(_fan_rj(f) order by z.at desc), '[]') from (
          select c.key, c.rp, max(c.at) at from fan_cast c where c.pid = p.id and c.ok and not ((uid is not null and c.user_id = uid) or (c.user_id is null and s is not null and c.sid = s))
            and coalesce(c.sid, '') not like 'qa\_%' and not exists (select 1 from profiles pr where pr.id = c.user_id and pr.test_tag = 'qa') group by 1, 2 order by 3 desc limit 6) z
          join fan_role f on f.key = z.key and f.rp = z.rp),
      'roles', (select coalesce(jsonb_agg(_fan_rj(f) order by (f.ord <= 3) desc, f.votes desc), '[]') from (select * from fan_role f where f.pid = p.id order by (f.ord <= 3) desc, f.votes desc limit 24) f),
      'mine', (select coalesce(jsonb_agg(_fan_rj(f) || jsonb_build_object('at', c.at) order by c.at desc), '[]') from fan_cast c join fan_role f on f.key = c.key and f.rp = c.rp
          where c.pid = p.id and c.ok and ((uid is not null and c.user_id = uid) or (c.user_id is null and c.sid = s))),
      'near', (select jsonb_build_object('id', q.id, 'name', q.name) from (
          select b.id, b.name, count(*) n from (select code, count(*) c from film_type where person_id = p.id and code is not null group by 1 order by 2 desc limit 2) mc
            join film_type t on t.code = mc.code join people b on b.id = t.person_id
          where b.id <> p.id and b.gender = p.gender and b.region = p.region and b.died is null and b.merged_into is null and abs(extract(year from b.birth) - extract(year from p.birth)) <= 9 and not _fan_hidden(b.id) and not _name_amb(b.name)
          group by 1, 2 having count(*) >= 2 order by count(*) * 2 + abs(hashtext(d || b.id)) % 5 desc limit 1) q));
  elsif p_k = 'w' then
    k := _fan_key(p_ref); if k is null then return null; end if;
    select * into w from ip_work where key = k; if w.key is null then return null; end if;
    return jsonb_build_object('k', 'w', 'ref', p_ref, 'key', k, 'label', w.title, 'y', w.year, 'po', w.poster,
      'who', (select coalesce(jsonb_agg(name), '[]') from (select name from fan_role where key = k order by ord limit 6) q),
      'today', (with fm as materialized (select x.pid, ln(1 + max(x.votes)) l from fan_role x where x.ord <= 3 and x.votes >= 15 and x.pid is not null group by 1 having count(*) >= 3)
          select coalesce(jsonb_agg(_fan_rj(r0.fx) || jsonb_build_object('cands', cc.j) order by r0.dn, (r0.fx).ord), '[]') from (
          select fr as fx, exists (select 1 from fan_cast c where c.m = 'w' and c.key = k and c.rp = fr.rp and ((uid is not null and c.user_id = uid) or (c.user_id is null and c.sid = s))) dn
          from fan_role fr where fr.key = k and fr.gender in (1, 2) order by fr.ord limit 5) r0
        cross join lateral (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', q.name) order by q.sc desc), '[]') j from (
          select b.id, b.name, fm.l * 4 + least(coalesce(b.pop, 0), 40) * 0.1 - abs(ty - extract(year from b.birth)::int - coalesce((r0.fx).age, 35)) * 1.2 + abs(hashtext(d || (r0.fx).rp || b.id)) % 14 sc
          from fm join people b on b.id = fm.pid where b.gender = (r0.fx).gender and b.region = case when w.lang = 'ko' then 'kr' else coalesce((r0.fx).region, 'intl') end and b.died is null and b.merged_into is null and not coalesce(b.blocked, false)
            and b.birth <= current_date - interval '19 years' and abs(ty - extract(year from b.birth)::int - coalesce((r0.fx).age, 35)) <= 9
            and not exists (select 1 from ip_cast i where i.key = k and i.tmdb_person = b.tmdb_id)
          order by sc desc limit 10) q where not _fan_hidden(q.id) and not _name_amb(q.name)) cc),
      'others', (select coalesce(jsonb_agg(z.j order by z.at desc), '[]') from (
          select max(c.at) at, jsonb_agg(jsonb_build_object('rp', c.rp, 'ch', f.ch, 'pid', c.pid, 'name', b.name) order by f.ord) j
          from fan_cast c join fan_role f on f.key = c.key and f.rp = c.rp join people b on b.id = c.pid
          where c.m = 'w' and c.key = k and not _fan_hidden(c.pid) and not ((uid is not null and c.user_id = uid) or (c.user_id is null and s is not null and c.sid = s))
            and coalesce(c.sid, '') not like 'qa\_%' and not exists (select 1 from profiles pr where pr.id = c.user_id and pr.test_tag = 'qa')
          group by coalesce(c.user_id::text, c.sid) order by 1 desc limit 5) z),
      'roles', (select coalesce(jsonb_agg(_fan_rj(f) || jsonb_build_object('v', (select l.v from fan_like l where l.key = k and l.rp = f.rp and ((uid is not null and l.user_id = uid) or (l.user_id is null and l.sid = s)) limit 1)) order by f.ord), '[]')
          from (select * from fan_role where key = k order by ord limit 12) f),
      'mine', (select coalesce(jsonb_agg(_fan_rj(f) || jsonb_build_object('at', c.at, 'pid', c.pid, 'name', b.name) order by f.ord), '[]') from fan_cast c join fan_role f on f.key = c.key and f.rp = c.rp join people b on b.id = c.pid
          where c.m = 'w' and c.key = k and ((uid is not null and c.user_id = uid) or (c.user_id is null and c.sid = s))),
      'near', (select to_jsonb(q) - 'sc' from (
          select iw.key, iw.title t, iw.year y, iw.poster po, (select array_agg(g) from unnest(iw.genres) g where g = any(w.genres) and g <> '드라마') g,
            coalesce(array_length(array(select unnest(iw.genres) intersect select unnest(w.genres)), 1), 0)::numeric * 6 / greatest(array_length(iw.genres, 1), array_length(w.genres, 1), 1) + ln(1 + v.votes) + abs(hashtext(d || iw.key)) % 3 sc
          from (select key, max(votes) votes from fan_role where lang = w.lang and votes >= 60 group by 1) v join ip_work iw on iw.key = v.key
          where iw.key <> k and iw.genres && w.genres and split_part(iw.key, ':', 1) = split_part(k, ':', 1) and iw.poster is not null and not (iw.genres && array['애니메이션', '도감 숨김', '다큐멘터리', 'Reality', 'Talk'])
          order by sc desc limit 1) q));
  end if;
  return null;
end $f$;

create or replace function _fan_quota() returns void language sql security definer set search_path to 'public' as $f$ select api_quota_hit('fan_put', 300, 900) $f$;
revoke all on function _fan_quota() from public, anon, authenticated;

create or replace function fan_cast_put(p_m text, p_key text, p_rp bigint, p_pid bigint, p_ok boolean default true, p_sid text default null) returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare uid uuid := auth.uid(); f fan_role; p people; kid bigint;
begin
  if uid is null and coalesce(p_sid, '') !~ '^[A-Za-z0-9_-]{6,64}$' then raise exception '잠시 후 다시 골라 주세요'; end if;
  if p_m is null or p_m not in ('a', 'w') then raise exception '잠시 후 다시 골라 주세요'; end if;
  perform _fan_quota();
  select * into f from fan_role where key = p_key and rp = p_rp;
  select * into p from people where id = p_pid;
  if f.key is null or p.id is null or _fan_hidden(p_pid) or p.died is not null then raise exception '고를 수 없는 배역이나 배우예요'; end if;
  if f.gender in (1, 2) and p.gender in (1, 2) and f.gender <> p.gender then raise exception '이 배역과 맞지 않는 배우예요'; end if;
  if p_m = 'w' and p.birth > current_date - interval '19 years' then raise exception '고를 수 없는 배역이나 배우예요'; end if;
  select id into kid from fan_cast c where c.m = p_m and c.key = p_key and c.rp = p_rp and (p_m = 'w' or c.pid = p_pid)
    and ((uid is not null and c.user_id = uid) or (uid is null and c.user_id is null and c.sid = p_sid)) limit 1;
  if kid is not null then update fan_cast set pid = p_pid, ok = coalesce(p_ok, true), at = now() where id = kid;
  else insert into fan_cast(user_id, sid, m, key, rp, pid, ok) values (uid, p_sid, p_m, p_key, p_rp, p_pid, coalesce(p_ok, true)) on conflict do nothing; end if;
  return jsonb_build_object('ok', true);
end $f$;

create or replace function fan_like_put(p_key text, p_rp bigint, p_v text, p_sid text default null) returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare uid uuid := auth.uid();
begin
  if uid is null and coalesce(p_sid, '') !~ '^[A-Za-z0-9_-]{6,64}$' then raise exception '잠시 후 다시 골라 주세요'; end if;
  if p_v is null or p_v not in ('ch', 'act', 'duo') or not exists (select 1 from fan_role where key = p_key and rp = p_rp) then raise exception '잠시 후 다시 골라 주세요'; end if;
  perform _fan_quota();
  update fan_like set v = p_v, at = now() where key = p_key and rp = p_rp and ((uid is not null and user_id = uid) or (uid is null and user_id is null and sid = p_sid));
  if not found then insert into fan_like(user_id, sid, key, rp, v) values (uid, p_sid, p_key, p_rp, p_v) on conflict do nothing; end if;
  return fan_more(p_key, p_rp, p_v);
end $f$;

-- "무엇이 가장 좋았어요?" 답마다 이어지는 것: 인물이면 닮은 배역, 연기면 그 배우의 다른 배역, 호흡이면 상대역과 둘이 다시 만난 작품
create or replace function fan_more(p_key text, p_rp bigint, p_v text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare f fan_role; g text[]; o fan_role;
begin
  select * into f from fan_role where key = p_key and rp = p_rp; if f.key is null then return null; end if;
  if p_v = 'act' then
    return jsonb_build_object('v', p_v, 'l', (select coalesce(jsonb_agg(_fan_rj(x) order by (x.ord <= 3) desc, x.votes desc), '[]') from (select * from fan_role x where x.rp = p_rp and x.key <> p_key order by (x.ord <= 3) desc, x.votes desc limit 3) x));
  elsif p_v = 'ch' then
    select genres into g from ip_work where key = p_key;
    return jsonb_build_object('v', p_v, 'l', (select coalesce(jsonb_agg(_fan_rj(q.x) order by sc desc), '[]') from (select * from (
      select x, (select count(*) from unnest(iw.genres) z where z = any(g) and z <> '드라마') * 4 + ln(1 + x.votes) - abs(x.age - f.age) * 0.5 sc, row_number() over (partition by x.key order by x.ord) rn
        from fan_role x join ip_work iw on iw.key = x.key where x.gender = f.gender and x.ord <= 2 and x.lang = f.lang and x.key <> p_key and x.rp <> p_rp and x.votes >= 60 and abs(x.age - f.age) <= 8 and iw.genres && g and not ('애니메이션' = any(iw.genres))) q0 where rn = 1 order by sc desc limit 3) q));
  else
    select * into o from fan_role x where x.key = p_key and x.rp <> p_rp and x.gender in (1, 2) order by (x.gender <> f.gender and x.ord <= 3) desc, x.ord limit 1;
    if o.key is null then return null; end if;
    return jsonb_build_object('v', p_v, 'o', _fan_rj(o), 'l', (select coalesce(jsonb_agg(_fan_rj(x) order by x.votes desc), '[]') from fan_role x where x.rp = p_rp and x.key <> p_key and exists (select 1 from fan_role y where y.key = x.key and y.rp = o.rp)));
  end if;
end $f$;
revoke all on function fan_home(text, text, text), fan_cast_put(text, text, bigint, bigint, boolean, text), fan_like_put(text, bigint, text, text), fan_more(text, bigint, text) from public;
grant execute on function fan_home(text, text, text), fan_cast_put(text, text, bigint, bigint, boolean, text), fan_like_put(text, bigint, text, text), fan_more(text, bigint, text) to anon, authenticated;

-- 게스트가 기록 지우기를 누르면 이 기록도 함께
create or replace function public.guest_forget(p_sid text) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare n1 int; n2 int;
begin
  if p_sid is null or char_length(p_sid) not between 8 and 40 then return null; end if;
  delete from dna_result where sid = p_sid and user_id is null; get diagnostics n1 = row_count;
  delete from ux_events where sid = p_sid and user_id is null; get diagnostics n2 = row_count;
  delete from device_link where sid = p_sid and user_id is null;
  delete from watch_want where sid = p_sid and user_id is null;
  delete from fan_cast where sid = p_sid and user_id is null;
  delete from fan_like where sid = p_sid and user_id is null;
  return jsonb_build_object('dna', n1, 'events', n2);
end $function$;
