-- 211 (12/8 David): 기존 DB가 아니라 뉴스와 커뮤니티 동향을 상시 감시(Edge Function scout)
-- ip_watch: 아직 판이 없을 수도 있는 "실사화 될 작품" 감시 목록. 판권, 기획, 제작 확정, 출연 검토, 확정 보도와 커뮤니티 언급이 쌓이면 점수가 오름
-- scout_seen: 이미 읽은 기사 주소(다시 AI로 읽지 않음)
-- scout_add(rows): scout가 AI로 뽑은 줄을 넣음. 작품별로 합치고, 배우가 있는 줄은 cast_signal(207)로도 넣어 판 배역과 이음
-- admin_watch(days), admin_watch_set(id, status): 관리자 "캐스팅 발표" 탭의 "감시 중인 작품"

create table if not exists ip_watch(
  id bigserial primary key,
  key text not null unique,            -- cs_norm(title)
  title text not null,
  src_medium text,                     -- 웹소설, 웹툰, 소설, 만화, 게임, 오리지널, 모름
  src_title text,
  platform text,                       -- 방송사, OTT
  stage text not null default 'popular' check (stage in ('popular','rights','planning','casting','confirmed')),
  n_news int not null default 0,
  n_rumor int not null default 0,
  n_confirmed int not null default 0,
  n_comm int not null default 0,       -- 커뮤니티(블로그, 카페) 언급 수(네이버 검색 API가 있을 때)
  actors text[] not null default '{}',
  notes jsonb not null default '[]',   -- 최근 근거 [{d, t, u, s}] 10개
  score numeric not null default 0,
  topic_id text,
  work_id bigint,
  status text not null default 'watch' check (status in ('watch','opened','ignored')),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists ip_watch_score on ip_watch(status, score desc);
alter table ip_watch enable row level security;

create table if not exists scout_seen(url text primary key, at timestamptz not null default now());
alter table scout_seen enable row level security;

create or replace function ip_watch_rescore(wid bigint) returns void
language sql security definer set search_path to 'public' as $$
  update ip_watch w set
    score = (case stage when 'popular' then 1 when 'rights' then 3 when 'planning' then 4 when 'casting' then 6 else 8 end)
            + least(n_news, 10) * 0.5 + ln(1 + n_comm) * 0.5
            + case when src_medium in ('웹소설','소설','웹툰','만화','게임') then 1 else 0 end,
    topic_id = coalesce(topic_id, (select t.id from topics t where cs_norm(t.title) = w.key and coalesce(t.auto->>'status','') <> 'rejected' order by t.created_at desc limit 1)),
    work_id = coalesce(work_id, (select x.id from work x where cs_norm(x.title) = w.key order by (x.year is null) desc limit 1))
  where id = wid;
  update ip_watch set status = 'opened' where id = wid and topic_id is not null and status = 'watch';
$$;

create or replace function scout_add(rows jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; wid bigint; isnew boolean; k text; st text; ord text[] := array['popular','rights','planning','casting','confirmed']; nw int := 0; ns int := 0; sig jsonb := '[]';
begin
  if coalesce(auth.role(),'') <> 'service_role' then perform admin_check(); end if;
  for r in select * from jsonb_array_elements(rows) loop
    k := cs_norm(r->>'work');
    if k = '' or length(k) < 2 then continue; end if;
    st := case when r->>'stage' in ('rumor') then 'casting' when r->>'stage' in ('confirmed') then 'confirmed'
               when r->>'stage' in ('popular','rights','planning','casting','confirmed') then r->>'stage' else 'popular' end;
    insert into ip_watch(key, title, src_medium, src_title, platform, stage)
    values (k, left(r->>'work',120), nullif(r->>'src_medium',''), nullif(left(r->>'src_title',120),''), nullif(left(r->>'platform',40),''), st)
    on conflict (key) do update set
      src_medium = coalesce(case when ip_watch.src_medium in ('모름') then null else ip_watch.src_medium end, excluded.src_medium, ip_watch.src_medium),
      src_title = coalesce(ip_watch.src_title, excluded.src_title),
      platform = coalesce(ip_watch.platform, excluded.platform),
      stage = case when array_position(ord, excluded.stage) > array_position(ord, ip_watch.stage) then excluded.stage else ip_watch.stage end,
      last_seen = now()
    returning id, (xmax = 0) into wid, isnew;
    if isnew then nw := nw + 1; end if;
    update ip_watch set
      n_news = n_news + case when coalesce(r->>'kind','news') = 'news' then 1 else 0 end,
      n_comm = n_comm + coalesce((r->>'comm')::int, 0),
      n_rumor = n_rumor + case when r->>'stage' = 'rumor' then 1 else 0 end,
      n_confirmed = n_confirmed + case when r->>'stage' = 'confirmed' then 1 else 0 end,
      actors = case when coalesce(r->>'name','') <> '' and not (r->>'name' = any(actors)) then (actors || (r->>'name'))[1:12] else actors end,
      notes = (jsonb_build_array(jsonb_build_object('d', coalesce(r->>'pub', now()::text), 't', left(r->>'title',140), 'u', r->>'url', 's', st, 'n', r->>'name', 'c', r->>'ch')) || notes) - 10
    where id = wid;
    perform ip_watch_rescore(wid);
    if coalesce(r->>'name','') <> '' and r->>'stage' in ('rumor','confirmed','declined') then
      sig := sig || jsonb_build_array(jsonb_build_object('news_id', r->>'news_id', 'work', r->>'work', 'ch', r->>'ch', 'name', r->>'name', 'stage', r->>'stage', 'pub', r->>'pub'));
    end if;
  end loop;
  if jsonb_array_length(sig) > 0 then ns := cast_signal_add(sig); end if;
  return jsonb_build_object('new_works', nw, 'signals', ns);
end $$;
revoke all on function scout_add(jsonb) from public, anon;

create or replace function admin_watch(days int default 90) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return coalesce((select jsonb_agg(to_jsonb(w) order by w.score desc, w.last_seen desc) from (
    select id, title, src_medium, src_title, platform, stage, n_news, n_rumor, n_confirmed, n_comm, actors, notes, round(score,1) score, topic_id, status, first_seen, last_seen
    from ip_watch where status = 'watch' and last_seen > now() - make_interval(days => days) order by score desc limit 60) w), '[]'::jsonb);
end $$;

create or replace function admin_watch_set(wid bigint, st text) returns void
language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); if st not in ('watch','opened','ignored') then raise exception 'bad status'; end if; update ip_watch set status = st where id = wid; end $$;
