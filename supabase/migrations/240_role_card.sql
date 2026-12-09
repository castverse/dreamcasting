-- 240 이슈 15 1번: 배역 분석 카드(role_card). 열린 배역마다 한 장, 후보 묶음(in_set 또는 seed 후보)이 바뀔 때만 다시 만듦(sig)
-- 카드: 배역 요약, 배역 결 태그, 후보마다 결 태그, 비슷한 배역 이력(그 배우가 실제로 맡은 배역 중 이 배역과 닮은 것), 원작 이미지와의 거리, 근거 한 줄
-- 만들기는 Edge Function rolecard(5배역씩 묶어 3묶음 병렬, cron dc-rolecard 10분마다 최대 30배역, 868개 약 5시간)
-- 쓰는 곳: buddy_brief가 카드가 있으면 카드 요약과 근거를 배역 근거로 돌려줌(짝꿍 추천, 다음 단계의 탐색 큐레이션이 같은 재료를 씀)
create table if not exists public.role_card(
  role_id bigint primary key references roles(id) on delete cascade,
  sig text not null,
  card jsonb not null,
  model text,
  at timestamptz not null default now());
alter table public.role_card enable row level security;
revoke all on public.role_card from anon, authenticated;

create or replace function public._role_sig(p_rid bigint) returns text language sql stable security definer set search_path to 'public' as $$
  select md5(coalesce(string_agg(c.id::text, ',' order by c.id), '')) from candidates c where c.role_id = p_rid and (c.in_set or c.pick = 'seed') $$;

-- 만들 차례인 배역과 재료(서버 전용)
create or replace function public.rolecard_todo(lim int default 15) returns jsonb
 language plpgsql security definer set search_path to 'public' as $$
declare r jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  with todo as (
    select r.id, _role_sig(r.id) sig from roles r
    where r.stage in ('dream','rumor') and role_open(r.id)
      and (select count(*) from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed')) >= 2
      and not exists(select 1 from role_card k where k.role_id = r.id and k.sig = _role_sig(r.id))
    order by (select count(*) from votes v where v.role_id = r.id) desc, r.id desc
    limit least(greatest(coalesce(lim, 15), 1), 40))
  select coalesce(jsonb_agg(jsonb_build_object(
    'role_id', r.id, 'sig', d.sig, 'role', r.ch, 'orig_actor', r.orig, 'descr', r.descr, 'slot', r.slot,
    'work', t.title, 'cat', t.cat, 'year', t.work->>'year', 'genres', t.work->'genres',
    'candidates', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name,
        'credits', (select coalesce(jsonb_agg(x), '[]') from (
            select jsonb_build_object('work', w.title, 'year', w.year, 'ch', ic.character, 'genres', w.genres) x
            from ip_cast ic join ip_work w on w.key = ic.key
            where ic.tmdb_person = coalesce(pe.tmdb_id, cp.tmdb_id) and ic.ord <= 5 and coalesce(ic.character, '') <> ''
            order by coalesce(w.pop, 0) desc limit 6) q)) order by c.id), '[]')
      from candidates c left join people pe on pe.id = c.person_id left join cast_pool cp on cp.id = c.pool_id
      where c.role_id = r.id and (c.in_set or c.pick = 'seed')))), '[]') into r
  from todo d join roles r on r.id = d.id join topics t on t.id = r.topic_id;
  return r;
end $$;

create or replace function public.rolecard_put(p_rid bigint, p_sig text, p_card jsonb, p_model text) returns void
 language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  insert into role_card(role_id, sig, card, model, at) values (p_rid, p_sig, p_card, p_model, now())
  on conflict (role_id) do update set sig = excluded.sig, card = excluded.card, model = excluded.model, at = now();
end $$;

-- 짝꿍 배역 근거: 후보 묶음이 같은 카드가 있으면 카드를 씀(없으면 예전처럼 role_brief_ai 7일 캐시)
create or replace function public.buddy_brief(p_rid bigint, p_model text)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare b jsonb; k jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select card into k from role_card where role_id = p_rid and sig = _role_sig(p_rid);
  if k is not null then
    b := jsonb_build_object('summary', k->>'summary', 'tags', k->'tags', 'by', 'card',
      'cands', (select coalesce(jsonb_agg(jsonb_build_object('id', (x->>'id')::bigint,
        'line', concat_ws(' ', x->>'line', case when x->'similar' ? 'work' then '(비슷한 배역: 《' || (x->'similar'->>'work') || '》 ' || coalesce(x->'similar'->>'ch','') || ')' end),
        'tags', x->'tags', 'orig_gap', x->>'orig_gap')), '[]') from jsonb_array_elements(coalesce(k->'cands','[]')) x));
  else
    select brief into b from role_brief_ai where role_id = p_rid and model = p_model and at > now() - interval '7 days';
  end if;
  return jsonb_build_object('cached', b, 'src', mcp_role_brief(p_rid),
    'rtype', (select to_jsonb(rt) from (select * from roles where id = p_rid) rt) -> 'rtype');
end $function$;

-- 10분마다 rolecard 깨우기(buddy와 같은 열쇠)
create or replace function public._rolecard_wake() returns void language plpgsql security definer set search_path to 'public' as $$
declare b text; kk text;
begin
  if not exists(select 1 from roles r where r.stage in ('dream','rumor') and role_open(r.id) and not exists(select 1 from role_card k where k.role_id = r.id and k.sig = _role_sig(r.id)) limit 1) then return; end if;
  select substring(command from 'Bearer [A-Za-z0-9._-]+') into b from cron.job where jobname = 'dc-recommend-w0';
  select v into kk from ops_secret where k = 'buddy_wake';
  if b is null or kk is null then return; end if;
  perform net.http_post(url := 'https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/rolecard',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', b, 'x-buddy-key', kk), body := '{}'::jsonb, timeout_milliseconds := 150000);
end $$;
select cron.schedule('dc-rolecard', '*/10 * * * *', $c$select _rolecard_wake()$c$);
