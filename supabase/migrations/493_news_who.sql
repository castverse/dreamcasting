-- 493 소식 속 배우 확인과 사진 검수(12/29 David: 《어벤져스: 둠스데이》 "2위 유지" 기사에 호사카 유지 교수 사진)
-- 글자만 같아서 뽑힌 이름은 확인 대기로 두고(names는 비움), Edge Function newswho가 확인한 이름만 names에 넣음. 운영자가 고친 소식(lock)은 다시 바꾸지 않음
-- names_ck: {st: wait|done, raw: 처음 뽑힌 이름, r: [{n, v, main, q, why}], main: 사진에 쓸 이름, at, tries, lock}
alter table news_item add column if not exists names_ck jsonb;
create index if not exists news_item_who_wait on news_item (id) where names_ck->>'st' = 'wait';

create or replace function public._news_who_wait() returns trigger language plpgsql set search_path to 'public' as $f$
begin
  if new.names_ck is null then
    if coalesce(cardinality(new.names), 0) > 0 then
      new.names_ck := jsonb_build_object('st', 'wait', 'raw', to_jsonb(new.names)); new.names := '{}';
    else new.names_ck := jsonb_build_object('st', 'done', 'raw', '[]'::jsonb, 'r', '[]'::jsonb, 'main', '[]'::jsonb); end if;
  end if;
  return new;
end $f$;
create or replace trigger news_item_who before insert on news_item for each row execute function _news_who_wait();

-- 이름이 같은 사람 가운데 우리 사이트가 보여 주는 한 사람의 짧은 소개
create or replace function public._who_desc(p_n text) returns text language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select concat_ws(', ', nullif(p.name_en, ''),
      case p.gender when 1 then '여성' when 2 then '남성' end, extract(year from p.birth)::int || '년생',
      case p.region when 'kr' then '한국' when 'jp' then '일본' when 'cn' then '중화권' when 'intl' then '영미권' end,
      case when p.acted then '배우' else nullif(array_to_string(p.kinds, '/'), '') end,
      (select '소속 ' || string_agg(distinct a.name, ', ') from person_affil a where a.person_id = p.id and a.kind = 'group'),
      (select '출연작 ' || string_agg(x.t, ', ') from (select w->>'title' t from jsonb_array_elements(case when jsonb_typeof(p.profile->'works') = 'array' then p.profile->'works' else '[]'::jsonb end) w
         where w->>'nf' is null order by case when w->>'votes' ~ '^[0-9]+$' then (w->>'votes')::int else 0 end desc limit 5) x))
    from people p where p.name = p_n and p.merged_into is null order by p.tmdb_id is null, p.pop desc nulls last limit 1), '정보 없음')
$f$;

create or replace function public.news_who_todo(p_n integer default 36, p_ids bigint[] default null) returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'title', n.title, 'summary', n.summary,
    'works', (select coalesce(jsonb_agg(distinct w), '[]') from (select t.title w from topics t where t.id = any(n.tids)
        union select jsonb_array_elements_text(case when jsonb_typeof(n.link_check->'works') = 'array' then n.link_check->'works' else '[]'::jsonb end)) a),
    'chars', (select coalesce(jsonb_agg(distinct split_part(r.ch, ' (', 1)), '[]') from roles r where r.topic_id = any(n.tids)),
    'cands', (select coalesce(jsonb_agg(jsonb_build_object('n', c, 'd', _who_desc(c))), '[]') from jsonb_array_elements_text(n.names_ck->'raw') c))), '[]')
  from (select * from news_item i where case when p_ids is null then i.names_ck->>'st' = 'wait' and coalesce((i.names_ck->>'tries')::int, 0) < 5 else i.id = any(p_ids) and jsonb_array_length(i.names_ck->'raw') > 0 end
        and coalesce(i.names_ck->>'lock', '') <> 'true' order by i.pub desc nulls last limit least(greatest(p_n, 1), 60)) n
$f$;

create or replace function public.news_who_put(p_rows jsonb, p_tried bigint[] default '{}') returns integer language plpgsql security definer set search_path to 'public' as $f$
declare c int;
begin
  update news_item n set
    names = array(select e->>'n' from jsonb_array_elements(x->'res') with ordinality q(e, o) where e->>'v' = 'yes' order by (e->>'main')::boolean desc, o),
    names_ck = n.names_ck || jsonb_build_object('st', 'done', 'at', now(), 'r', x->'res',
      'main', (select coalesce(jsonb_agg(e->>'n' order by o), '[]') from jsonb_array_elements(x->'res') with ordinality q(e, o) where e->>'v' = 'yes' and (e->>'main')::boolean))
  from jsonb_array_elements(p_rows) x where n.id = (x->>'id')::bigint and coalesce(n.names_ck->>'lock', '') <> 'true';
  get diagnostics c = row_count;
  -- 답을 못 받은 소식은 다음에 다시(다섯 번까지. 그 뒤에는 배우 이름 없이 남고 검수 칸에 보임)
  update news_item n set names_ck = names_ck || jsonb_build_object('tries', coalesce((names_ck->>'tries')::int, 0) + 1)
   where n.id = any(p_tried) and n.names_ck->>'st' = 'wait';
  return c;
end $f$;

-- 운영자 검수
create table if not exists photo_off (name text primary key, old_url text, old_at timestamptz, on_ boolean not null default true, at timestamptz not null default now());
alter table photo_off enable row level security;
create or replace function public.admin_news_who(p_f text default 'need', p_lim integer default 40, p_q text default null) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  perform op_check();
  return (select jsonb_build_object('need', (select count(*) from news_item i where not i.hidden and i.pub > now() - interval '30 days' and _news_need(i.names_ck)),
    'wait', (select count(*) from news_item i where i.names_ck->>'st' = 'wait'),
    'rows', coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'title', n.title, 'source', n.source, 'url', n.url, 'pub', n.pub, 'summary', n.summary, 'thumb', n.thumb, 'names', n.names, 'hidden', n.hidden, 'ck', n.names_ck,
      'poster', (select t.work->>'poster' from topics t where t.id = any(n.tids) limit 1),
      'ph', (select coalesce(jsonb_object_agg(c, jsonb_build_object('u', coalesce(nullif((select a.photo from actor_meta a where a.name = c limit 1), ''), (select k.url from tmdb_cache k where k.k = 'p:' || c), ''), 'd', _who_desc(c), 'off', exists (select 1 from photo_off o where o.name = c and o.on_))), '{}') from jsonb_array_elements_text(n.names_ck->'raw') c)
      ) order by n.pub desc), '[]'))
    from (select * from news_item i where i.pub > now() - interval '30 days' and jsonb_array_length(i.names_ck->'raw') > 0
      and (coalesce(p_q, '') = '' or i.title ilike '%' || p_q || '%' or i.names_ck->'raw' ? p_q)
      and case p_f when 'need' then not i.hidden and _news_need(i.names_ck) when 'mine' then i.names_ck->>'lock' = 'true' or i.hidden else not i.hidden end
      order by i.pub desc limit least(greatest(p_lim, 1), 100)) n);
end $f$;
-- 사람이 볼 소식: AI가 정하지 못한 이름이 있거나, 다섯 번 시도해도 확인하지 못한 것
create or replace function public._news_need(c jsonb) returns boolean language sql immutable as $f$
  select coalesce(c->>'lock', '') <> 'true' and (c->'r' @> '[{"v":"unsure"}]' or (c->>'st' = 'wait' and coalesce((c->>'tries')::int, 0) >= 5))
$f$;
-- 이름마다 yes, no와 사진에 쓸 이름을 운영자가 정함. 이 뒤로 자동 확인이 덮어쓰지 않음
create or replace function public.admin_news_who_set(nid bigint, p_ok text[], p_main text[] default '{}') returns void language plpgsql security definer set search_path to 'public' as $f$
begin
  perform op_check();
  update news_item n set names = array(select c from unnest(p_ok) c where n.names_ck->'raw' ? c order by not (c = any(p_main))),
    names_ck = n.names_ck || jsonb_build_object('st', 'done', 'lock', true, 'at', now(),
      'main', (select coalesce(jsonb_agg(c), '[]') from unnest(p_main) c where c = any(p_ok) and n.names_ck->'raw' ? c))
  where n.id = nid;
end $f$;
-- 배우 사진 자체가 다른 사람일 때: 사이트 전체에서 그 이름의 사진을 비움(되돌릴 수 있게 옛 값을 남김)
create or replace function public.admin_photo_off(p_name text, on_ boolean default true) returns void language plpgsql security definer set search_path to 'public' as $f$
declare o photo_off;
begin
  perform op_check();
  if exists (select 1 from actor_meta where name = p_name and coalesce(photo, '') <> '') then raise exception '따로 골라 둔 사진이라 여기서는 뺄 수 없어요'; end if;
  if admin_photo_off.on_ then
    insert into photo_off(name, old_url, old_at) select p_name, (select url from tmdb_cache where k = 'p:' || p_name), (select updated_at from tmdb_cache where k = 'p:' || p_name) on conflict (name) do update set old_url = excluded.old_url, old_at = excluded.old_at, on_ = true, at = now() where not photo_off.on_;
    insert into tmdb_cache(k, url, updated_at) values ('p:' || p_name, '', '2099-01-01') on conflict (k) do update set url = '', updated_at = '2099-01-01';
  else
    select * into o from photo_off f where f.name = p_name and f.on_; if not found then return; end if;
    update tmdb_cache set url = coalesce(o.old_url, ''), updated_at = coalesce(o.old_at, '2000-01-01') where k = 'p:' || p_name;
    update photo_off f set on_ = false, at = now() where f.name = p_name;
  end if;
end $f$;

revoke all on function _news_who_wait(), _who_desc(text), news_who_todo(integer, bigint[]), news_who_put(jsonb, bigint[]), _news_need(jsonb) from public, anon, authenticated;
grant execute on function news_who_todo(integer, bigint[]), news_who_put(jsonb, bigint[]) to service_role;
revoke all on function admin_news_who(text, integer, text), admin_news_who_set(bigint, text[], text[]), admin_photo_off(text, boolean) from public, anon;
grant execute on function admin_news_who(text, integer, text), admin_news_who_set(bigint, text[], text[]), admin_photo_off(text, boolean) to authenticated;
revoke all on photo_off from anon, authenticated;

-- 화면에 사진으로 쓸 이름(pic)을 함께 줌. 아직 확인 전인 옛 기사는 빈 목록
do $m$ declare d text := pg_get_functiondef('public.news_feed(integer,text,text[])'::regprocedure); a text := 'n.summary, n.tids, n.names,';
begin
  if position('names_ck' in d) = 0 then
    if position(a in d) = 0 then raise exception 'news_feed 모양이 달라짐'; end if;
    execute replace(d, a, a || E'\n      coalesce(n.names_ck->''main'', ''[]''::jsonb) pic,');
  end if;
end $m$;
-- 10분마다 도는 묶음(dc-m-fill)에 조각으로: 확인할 소식이 있을 때만
do $m$ declare d text := pg_get_functiondef('public._job_fill(integer)'::regprocedure); a text := '  if (p / 10) % 3 = 0 then';
begin
  if position('newswho' in d) = 0 then
    if position(a in d) = 0 then raise exception '_job_fill 모양이 달라짐'; end if;
    execute replace(d, a, E'  perform _job_try(''newswho'', $q$select public._cron_call(''newswho'', ''{"n":48}'', 140000) where exists (select 1 from public.news_item where names_ck->>''st'' = ''wait'' and coalesce((names_ck->>''tries'')::int, 0) < 5)$q$);\n' || a);
  end if;
end $m$;

-- 이미 있는 소식: 지금 이름을 남긴 채 모두 확인 대기로. 확인이 끝나면 맞는 이름만 남음(지우지 않음, raw에 처음 이름)
select backup_table('news_item');
update news_item set names_ck = case when coalesce(cardinality(names), 0) > 0 then jsonb_build_object('st', 'wait', 'raw', to_jsonb(names))
  else jsonb_build_object('st', 'done', 'raw', '[]'::jsonb, 'r', '[]'::jsonb, 'main', '[]'::jsonb) end where names_ck is null;
