-- 207 (12/8 David): 실제 캐스팅 발표를 미리 맞힌 팬이 자랑하게
-- 계기: 궁에는 개꽃이 산다. 3/23 "박은빈 출연 검토" 보도, 12/7 MBC 공식 발표. 우리는 판이 없어 투표도, 적중도, 바이럴도 없었음
-- 1) cast_signal: 지금 소식(news_item)에서 AI가 뽑은 "작품, 배역, 배우, 단계(rumor 검토, confirmed 확정, declined 고사)"를 판 배역에 잇기
--    rumor는 roles.rumor_at(처음 검토 보도 시각)과 배역 기록에 바로 반영. confirmed는 관리자가 한 번 눌러 결과 발표(오보 방지). 판이 없는 작품은 nomatch로 판 제안 대기
-- 2) cast_reveal(): 공식 발표 시각(ann) 전에 낸 표만 적중. 첫 검토 보도(rumor_at) 전에 맞힌 표는 1.5배와 "소문 전 적중". 적중자에게 알림(#hit/배역)
-- 3) my_hit(), reveal_stats(): 적중 인증 카드와 결과 숫자. 4) admin_cast_queue(), admin_reveal(), admin_cast_skip(): 관리자 "캐스팅 발표" 탭

alter table roles add column if not exists rumor_at timestamptz;
alter table roles add column if not exists announced_at timestamptz;

create table if not exists cast_signal(
  id bigserial primary key,
  news_id bigint references news_item(id) on delete cascade,
  work text not null,
  ch text,
  name text not null,
  stage text not null check (stage in ('rumor','confirmed','declined')),
  pub timestamptz not null,
  topic_id text, role_id bigint, person_id bigint, work_id bigint,
  status text not null default 'new' check (status in ('new','applied','rejected','nomatch')),
  note text,
  created_at timestamptz not null default now(),
  unique(news_id, name)
);
create index if not exists cast_signal_role on cast_signal(role_id);
create index if not exists cast_signal_status on cast_signal(status, created_at desc);
alter table cast_signal enable row level security;

create table if not exists cast_reveal(
  role_id bigint primary key references roles(id) on delete cascade,
  name text not null,
  ann_at timestamptz not null,
  rumor_at timestamptz,
  news_id bigint,
  voters int not null default 0,      -- 발표 전 투표한 사람
  share real,                          -- 발표 전 그 배우 득표율(가중치 기준)
  hits int not null default 0,         -- 발표 전 그 배우를 고른 사람
  rumor_voters int not null default 0, -- 첫 검토 보도 전 투표한 사람
  rumor_hits int not null default 0,   -- 첫 검토 보도 전 그 배우를 고른 사람
  first_hit_at timestamptz,
  post text,                           -- 공식 SNS 게시 초안(관리자 확인 후 사람이 올림)
  created_at timestamptz not null default now()
);
alter table cast_reveal enable row level security;
drop policy if exists cast_reveal_read on cast_reveal;
create policy cast_reveal_read on cast_reveal for select using (true);

create or replace function cs_norm(s text) returns text language sql immutable as $$
  select regexp_replace(lower(regexp_replace(coalesce(s,''), '\([^)]*\)', '', 'g')), '[^가-힣a-z0-9぀-ヿ一-鿿]', '', 'g') $$;

-- 신호 하나를 판, 배역, 작품, 배우에 잇고 rumor는 바로 반영
create or replace function cs_match(sid bigint) returns text
language plpgsql security definer set search_path to 'public' as $$
declare s cast_signal; tid text; rid bigint; wid bigint; pid bigint; n int; nm text; first boolean;
begin
  select * into s from cast_signal where id = sid; if s.id is null or s.status <> 'new' then return s.status; end if;
  nm := cs_norm(s.name);
  select id into pid from people where cs_norm(name) = nm or nm = any(select cs_norm(x) from unnest(coalesce(aliases,'{}')) x) order by fans desc nulls last limit 1;
  select id into wid from work where cs_norm(title) = cs_norm(s.work) order by (year is null) desc, year desc nulls last limit 1;
  -- 같은 작품의 판(열린 판 먼저, 최근 회차 먼저)
  select t.id into tid from topics t
   where (cs_norm(t.title) = cs_norm(s.work) or cs_norm(t.work->>'title') = cs_norm(s.work)) and coalesce(t.auto->>'status','') <> 'pending'
   order by (t.closed_at is null) desc, t.season desc nulls last, t.created_at desc limit 1;
  if tid is not null then
    -- 배역: 기사 속 배역명 → 그 배우가 후보인 배역(한 곳일 때)
    if coalesce(s.ch,'') <> '' then
      select id into rid from roles where topic_id = tid and (cs_norm(ch) = cs_norm(s.ch) or cs_norm(orig) = cs_norm(s.ch) or cs_norm(ch) like '%' || cs_norm(s.ch) || '%') order by pos limit 1;
    end if;
    if rid is null then
      select count(distinct c.role_id), min(c.role_id) into n, rid from candidates c join roles r on r.id = c.role_id where r.topic_id = tid and cs_norm(c.name) = nm;
      if n <> 1 then rid := null; end if;
    end if;
  end if;
  update cast_signal set topic_id = tid, role_id = rid, work_id = wid, person_id = pid,
    status = case when tid is null then 'nomatch' when rid is null then 'new' when stage = 'confirmed' then 'new' else 'applied' end
   where id = sid;
  if rid is not null and s.stage in ('rumor','declined') then
    first := not exists(select 1 from cast_signal x where x.role_id = rid and cs_norm(x.name) = nm and x.stage = s.stage and x.id <> sid and x.status = 'applied');
    if s.stage = 'rumor' then update roles set rumor_at = least(coalesce(rumor_at, s.pub), s.pub) where id = rid and stage in ('dream','rumor'); end if;
    if first then
      update roles set events = coalesce(events,'[]'::jsonb) || jsonb_build_array(jsonb_build_object('d', to_char(s.pub at time zone 'Asia/Seoul','YYYY-MM-DD'), 't', s.name || case when s.stage = 'rumor' then ' 출연 검토 보도' else ' 출연 고사 보도' end, 'news', s.news_id)) where id = rid;
    end if;
  end if;
  return (select status from cast_signal where id = sid);
end $$;

-- newsfeed가 넣는 입구(서비스 키 또는 관리자)
create or replace function cast_signal_add(rows jsonb) returns int
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; sid bigint; k int := 0;
begin
  if coalesce(auth.role(),'') <> 'service_role' then perform admin_check(); end if;
  for r in select * from jsonb_array_elements(rows) loop
    if coalesce(r->>'work','') = '' or coalesce(r->>'name','') = '' or r->>'stage' not in ('rumor','confirmed','declined') then continue; end if;
    insert into cast_signal(news_id, work, ch, name, stage, pub)
    values (nullif(r->>'news_id','')::bigint, left(r->>'work',120), nullif(left(r->>'ch',80),''), left(r->>'name',60), r->>'stage', coalesce(nullif(r->>'pub','')::timestamptz, now()))
    on conflict (news_id, name) do nothing returning id into sid;
    if sid is not null then perform cs_match(sid); k := k + 1; sid := null; end if;
  end loop;
  return k;
end $$;
revoke all on function cast_signal_add(jsonb) from public, anon;
grant execute on function cast_signal_add(jsonb) to authenticated, service_role;

-- 결과 발표: ann 시각 전에 낸 표만 적중, rumor_at 전에 낸 표는 1.5배
create or replace function cast_reveal_run(rid bigint, nm text, ann timestamptz, nid bigint default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r roles; t topics; cid bigint; prop uuid; tot numeric; mine numeric; sh numeric; mult numeric; rv int; rh int; vv int; hh int; fh timestamptz; post text; pid bigint; dd int;
begin
  select * into r from roles where id = rid; if r.id is null then raise exception '배역이 없어요'; end if;
  if r.stage in ('cast','airing') then raise exception '이미 발표된 배역이에요'; end if;
  select * into t from topics where id = r.topic_id;
  select id, proposed_by into cid, prop from candidates where role_id = rid and cs_norm(name) = cs_norm(nm) order by id limit 1;
  if cid is null then
    select id into pid from people where cs_norm(name) = cs_norm(nm) order by fans desc nulls last limit 1;
    insert into candidates(role_id, name, person_id, kind, pick, pick_why, in_set) values (rid, nm, pid, 'actual', 'actual', '공식 발표 배우', false) returning id into cid;
    -- 후보 추가 트리거(nt_cands)가 팬에게 보내는 "후보에 올랐어요, 1위로 올려 볼까요?" 알림은 발표에는 맞지 않아 지움(같은 트랜잭션에서 만든 것만)
    delete from notices where kind = 'fan_race' and topic_id = r.topic_id and created_at >= now() and body like nm || ' 님이%';
  end if;
  select coalesce(sum(weight),0), count(distinct user_id) into tot, vv from votes where role_id = rid and created_at < ann;
  select coalesce(sum(weight),0), count(distinct user_id), min(created_at) into mine, hh, fh from votes where role_id = rid and candidate_id = cid and created_at < ann;
  select count(distinct user_id) into rv from votes where role_id = rid and r.rumor_at is not null and created_at < r.rumor_at;
  select count(distinct user_id) into rh from votes where role_id = rid and candidate_id = cid and r.rumor_at is not null and created_at < r.rumor_at;
  sh := case when tot > 0 then mine / tot else null end;
  mult := least(3, greatest(1, 0.5 / greatest(coalesce(sh,0), 0.01)));
  if prop is not null and exists(select 1 from candidates where id = cid and created_at < ann) then
    perform award(prop, round(500 * mult)::int, '캐스팅 적중 (첫 제안자)', 'hit-p:' || rid);
  end if;
  perform award(v.user_id, round(200 * mult * case when r.rumor_at is not null and v.created_at < r.rumor_at then 1.5 else 1 end)::int,
    case when r.rumor_at is not null and v.created_at < r.rumor_at then '캐스팅 적중 (소문 전)' else '캐스팅 적중 (발표 전)' end, 'hit-v:' || rid)
   from votes v where v.role_id = rid and v.candidate_id = cid and v.created_at < ann;
  update roles set stage = 'cast', actor = nm, final_share = sh, announced_at = ann,
    events = coalesce(events,'[]'::jsonb) || jsonb_build_array(jsonb_build_object('d', to_char(ann at time zone 'Asia/Seoul','YYYY-MM-DD'), 't', '캐스팅 공식 발표: ' || nm, 'news', nid))
   where id = rid;
  dd := greatest(0, floor(extract(epoch from (ann - fh)) / 86400))::int;
  post := case when vv >= 1 then
      '《' || t.title || '》 ' || r.ch || ' 역 ' || nm || ' 공식 발표. 캐스트버스 팬 ' || vv || '명 중 ' || hh || '명이 발표 전에 맞혔어요'
      || case when sh is not null and vv >= 20 then ' (득표율 ' || round(sh*100) || '%)' else '' end
      || case when rh > 0 then '. ' || rh || '명은 첫 검토 보도보다 먼저 골랐어요' else '' end
      || case when hh > 0 then '. 가장 먼저 맞힌 팬은 발표 ' || dd || '일 전에 골랐어요' else '' end || '.'
    else '《' || t.title || '》 ' || r.ch || ' 역 ' || nm || ' 공식 발표. 남은 배역은 캐스트버스에서 골라 보세요.' end;
  insert into cast_reveal(role_id, name, ann_at, rumor_at, news_id, voters, share, hits, rumor_voters, rumor_hits, first_hit_at, post)
  values (rid, nm, ann, r.rumor_at, nid, vv, sh, hh, rv, rh, fh, post)
  on conflict (role_id) do update set name = excluded.name, ann_at = excluded.ann_at, voters = excluded.voters, share = excluded.share, hits = excluded.hits,
    rumor_voters = excluded.rumor_voters, rumor_hits = excluded.rumor_hits, first_hit_at = excluded.first_hit_at, post = excluded.post;
  insert into notices(user_id, kind, topic_id, body, link)
  select v.user_id, 'hit', r.topic_id,
    '발표 전에 맞혔어요! 《' || t.title || '》 ' || r.ch || ' 역 ' || nm
    || case when r.rumor_at is not null and min(v.created_at) < r.rumor_at then '. 첫 검토 보도보다도 먼저였어요' else '' end || '. 적중 카드를 공유해 보세요',
    '#hit/' || rid
   from votes v where v.role_id = rid and v.candidate_id = cid and v.created_at < ann group by v.user_id;
  update cast_signal set status = 'applied' where role_id = rid and stage = 'confirmed' and cs_norm(name) = cs_norm(nm) and status = 'new';
  perform post_feed('hot', left(post, 200));
  return jsonb_build_object('voters', vv, 'hits', hh, 'share', sh, 'rumor_hits', rh, 'post', post);
end $$;
revoke all on function cast_reveal_run(bigint, text, timestamptz, bigint) from public, anon, authenticated;

create or replace function admin_reveal(sid bigint, rid bigint default null, ann timestamptz default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s cast_signal;
begin
  perform admin_check();
  select * into s from cast_signal where id = sid; if s.id is null then raise exception '신호가 없어요'; end if;
  if coalesce(rid, s.role_id) is null then raise exception '배역을 골라 주세요'; end if;
  update cast_signal set role_id = coalesce(rid, s.role_id) where id = sid;
  return cast_reveal_run(coalesce(rid, s.role_id), s.name, coalesce(ann, s.pub), s.news_id);
end $$;

create or replace function admin_cast_skip(sid bigint, why text default null) returns void
language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); update cast_signal set status = 'rejected', note = left(why,200) where id = sid; end $$;

-- 관리자 대기열: 확정 신호(발표 대기), 배역을 못 찾은 신호, 판 없는 작품(작품별로 묶음)
create or replace function admin_cast_queue(days int default 60) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return jsonb_build_object(
   'pending', coalesce((select jsonb_agg(x order by x->>'pub' desc) from (
      select jsonb_build_object('id', s.id, 'work', s.work, 'ch', s.ch, 'name', s.name, 'stage', s.stage, 'pub', s.pub, 'topic_id', s.topic_id, 'role_id', s.role_id,
        'title', t.title, 'role', r.ch, 'role_stage', r.stage, 'rumor_at', r.rumor_at,
        'news', jsonb_build_object('title', n.title, 'url', n.url, 'source', n.source),
        'roles', (select jsonb_agg(jsonb_build_object('id', rr.id, 'ch', rr.ch, 'stage', rr.stage) order by rr.pos) from roles rr where rr.topic_id = s.topic_id),
        'voters', (select count(distinct v.user_id) from votes v where v.role_id = s.role_id and v.created_at < s.pub),
        'hits', (select count(distinct v.user_id) from votes v join candidates c on c.id = v.candidate_id where v.role_id = s.role_id and cs_norm(c.name) = cs_norm(s.name) and v.created_at < s.pub)) x
      from cast_signal s left join topics t on t.id = s.topic_id left join roles r on r.id = s.role_id left join news_item n on n.id = s.news_id
      where s.status = 'new' and s.created_at > now() - make_interval(days => days)) q), '[]'::jsonb),
   'rumors', coalesce((select jsonb_agg(jsonb_build_object('work', s.work, 'ch', s.ch, 'name', s.name, 'stage', s.stage, 'pub', s.pub, 'title', t.title, 'role', r.ch) order by s.pub desc)
      from cast_signal s left join topics t on t.id = s.topic_id left join roles r on r.id = s.role_id
      where s.status = 'applied' and s.stage <> 'confirmed' and s.created_at > now() - make_interval(days => days)), '[]'::jsonb),
   'nomatch', coalesce((select jsonb_agg(x order by (x->>'n')::int desc, x->>'last' desc) from (
      select jsonb_build_object('work', min(s.work), 'work_id', max(s.work_id), 'n', count(*), 'last', max(s.pub),
        'items', jsonb_agg(jsonb_build_object('id', s.id, 'ch', s.ch, 'name', s.name, 'stage', s.stage, 'pub', s.pub, 'news', n.title, 'url', n.url) order by s.pub desc)) x
      from cast_signal s left join news_item n on n.id = s.news_id
      where s.status = 'nomatch' and s.created_at > now() - make_interval(days => days) group by cs_norm(s.work)) q), '[]'::jsonb),
   'reveals', coalesce((select jsonb_agg(jsonb_build_object('role_id', c.role_id, 'title', t.title, 'ch', r.ch, 'name', c.name, 'ann_at', c.ann_at, 'voters', c.voters, 'hits', c.hits, 'rumor_hits', c.rumor_hits, 'share', c.share, 'post', c.post) order by c.ann_at desc)
      from cast_reveal c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id where c.created_at > now() - make_interval(days => days)), '[]'::jsonb));
end $$;

-- 공개: 결과 숫자(누구나)
create or replace function reveal_stats(rid bigint) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('role_id', c.role_id, 'tid', r.topic_id, 'title', t.title, 'ch', r.ch, 'name', c.name, 'ann_at', c.ann_at, 'rumor_at', c.rumor_at,
    'voters', c.voters, 'hits', c.hits, 'share', case when c.voters >= 20 then c.share end, 'rumor_hits', c.rumor_hits, 'first_hit_at', c.first_hit_at, 'cat', t.cat)
  from cast_reveal c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id where c.role_id = rid $$;

-- 내 적중: 적중 인증 카드용
create or replace function my_hit(rid bigint) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); c cast_reveal; v votes; cn text; rk int; base jsonb;
begin
  base := reveal_stats(rid); if base is null then return null; end if;
  if u is null then return base || jsonb_build_object('me', null); end if;
  select * into c from cast_reveal where role_id = rid;
  select * into v from votes where role_id = rid and user_id = u;
  if v.user_id is null then return base || jsonb_build_object('me', jsonb_build_object('voted', false)); end if;
  select name into cn from candidates where id = v.candidate_id;
  if cs_norm(cn) = cs_norm(c.name) and v.created_at < c.ann_at then
    select count(distinct x.user_id) into rk from votes x join candidates k on k.id = x.candidate_id where x.role_id = rid and cs_norm(k.name) = cs_norm(c.name) and x.created_at < v.created_at;
    return base || jsonb_build_object('me', jsonb_build_object('voted', true, 'hit', true, 'at', v.created_at, 'days', floor(extract(epoch from (c.ann_at - v.created_at))/86400)::int,
      'rank', rk + 1, 'before_rumor', c.rumor_at is not null and v.created_at < c.rumor_at));
  end if;
  return base || jsonb_build_object('me', jsonb_build_object('voted', true, 'hit', false, 'pick', cn));
end $$;
grant execute on function reveal_stats(bigint), my_hit(bigint) to anon, authenticated;
