-- 12/29 보안 점검: 화면이 직접 부르는 서버 함수의 하루 상한, 집계 조회 상한, 접속 주소(IP)는 날마다 바뀌는 해시로만
insert into ops_secret(k, v) select 'ip_salt', encode(extensions.gen_random_bytes(24), 'hex') where not exists (select 1 from ops_secret where k = 'ip_salt');

create or replace function public._ip_key(p_ip text) returns text language sql stable security definer set search_path to 'public', 'extensions' as $f$
  select 'ip:h' || left(encode(digest(p_ip || (now() at time zone 'Asia/Seoul')::date::text || (select v from ops_secret where k = 'ip_salt'), 'sha256'), 'hex'), 24) $f$;
revoke all on function public._ip_key(text) from public, anon, authenticated;

create or replace function public._api_client() returns text language sql stable security definer set search_path to 'public' as $f$
  select coalesce(auth.uid()::text, (select case when x.ip is null or x.ip = '' then 'ip:srv' else _ip_key(x.ip) end from (select coalesce(
    nullif(current_setting('request.headers', true), '')::json->>'cf-connecting-ip',
    split_part(nullif(current_setting('request.headers', true), '')::json->>'x-forwarded-for', ',', 1),
    nullif(current_setting('request.headers', true), '')::json->>'x-real-ip') ip) x)) $f$;
revoke all on function public._api_client() from public, anon, authenticated;

create table if not exists public.edge_limit(fn text primary key, per_ip int not null, total int not null default 0);
alter table public.edge_limit enable row level security;
revoke all on public.edge_limit from anon, authenticated;
insert into public.edge_limit(fn, per_ip, total) values
 ('chem',500,0),('xh',150,1500),('offvid',300,3000),('meta',1000,15000),('wdetail',1000,15000),('rtype',500,4000),('orig',3000,0),('pimg',1500,0),
 ('wsearch',1500,0),('honors',1000,0),('sched',800,0),('linkmeta',300,0),('fanfeed',200,5000),('firenews',500,8000),('tmdb',6000,0)
 on conflict (fn) do nothing;

-- false면 상한을 넘음. total이 0이면 전체 상한 없음
create or replace function public.edge_hit(p_fn text, p_ip text, p_key text default '') returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare l edge_limit; n int; d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'forbidden'; end if;
  if coalesce(p_key, '') <> '' and exists (select 1 from ops_secret where k = 'buddy_wake' and v = p_key) then return true; end if;
  select * into l from edge_limit where fn = p_fn;
  if not found then return true; end if;
  if coalesce(p_ip, '') <> '' then
    insert into api_tick as a (k, fn, day, n) values (_ip_key(p_ip), 'edge:' || p_fn, d, 1) on conflict on constraint api_tick_pkey do update set n = a.n + 1 returning a.n into n;
    if n > l.per_ip then return false; end if;
  end if;
  if l.total > 0 then
    insert into api_tick as a (k, fn, day, n) values ('all', 'edge:' || p_fn, d, 1) on conflict on constraint api_tick_pkey do update set n = a.n + 1 returning a.n into n;
    if n > l.total then return false; end if;
  end if;
  return true;
end $f$;
revoke all on function public.edge_hit(text, text, text) from public, anon, authenticated;
grant execute on function public.edge_hit(text, text, text) to service_role;

-- 득표와 대결 집계를 배역마다 통째로 긁어 가지 못하게(본문은 그대로, 첫 줄만 더함)
create or replace function public.role_peek(rid bigint, cid bigint) returns jsonb language sql security definer set search_path to 'public' as $function$
  select api_quota_hit('role_peek', 1000, 2000);
  with t as (select v.candidate_id, sum(v.weight) s from votes v where v.role_id = rid group by 1)
  select jsonb_build_object('total', coalesce((select sum(s) from t),0), 'mine', coalesce((select s from t where candidate_id = cid),0),
    'top', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'v', t.s) order by t.s desc) from (select * from t order by s desc limit 3) t join candidates c on c.id = t.candidate_id), '[]'))
  where exists(select 1 from candidates where id = cid and role_id = rid)
$function$;
create or replace function public.vs_ratings(tid text) returns table(role_id bigint, cand_id bigint, r real, n integer, w integer, rk integer) language sql security definer set search_path to 'public' as $function$
  select api_quota_hit('vs_ratings', 500, 1000);
  select v.role_id, v.cand_id, v.r, v.n, v.w, (rank() over (partition by v.role_id order by v.r desc))::int
  from vs_rating v join roles ro on ro.id = v.role_id where ro.topic_id = tid and v.n >= 2 $function$;
create or replace function public.duel_stats(rid bigint, x bigint, y bigint) returns table(a bigint, a_votes integer, b bigint, b_votes integer) language sql security definer set search_path to 'public' as $function$
  select api_quota_hit('duel_stats', 800, 1500);
  select least(x,y), (select count(*)::int from duel_votes d where d.role_id = rid and d.a = least(x,y) and d.b = greatest(x,y) and d.winner = least(x,y)),
         greatest(x,y), (select count(*)::int from duel_votes d where d.role_id = rid and d.a = least(x,y) and d.b = greatest(x,y) and d.winner = greatest(x,y)) $function$;

-- 이미 쌓인 주소도 되돌릴 수 없는 해시로
update api_tick set k = 'ip:h' || left(encode(extensions.digest(k || day::text || (select v from ops_secret where k = 'ip_salt'), 'sha256'), 'hex'), 24) where k like 'ip:%' and k not like 'ip:h%' and k <> 'ip:srv';
notify pgrst, 'reload schema';
