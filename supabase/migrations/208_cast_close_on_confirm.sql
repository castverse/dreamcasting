-- 208 (12/8 David): 공식 발표가 확인되면 그 배역 투표를 바로 마감
-- 이미 결과가 나온 배역을 계속 고르게 두지 않음. 확정(confirmed) 보도가 판 배역에 연결되는 순간
--   stage cast, actor, announced_at을 넣어 투표, VS, 촉, 덱에서 모두 빠지게 함(기존 함수가 모두 stage dream, rumor만 다룸)
-- 포인트, 적중 알림, SNS 초안은 여전히 관리자 "결과 발표"에서(오보 방지). 관리자가 "아님"을 누르면 투표를 다시 엶
-- cs_rematch(): 판이 나중에 열린 작품(nomatch)도 매시간 다시 연결해 마감

alter table roles add column if not exists close_sid bigint;   -- 이 배역을 마감시킨 cast_signal
alter table roles add column if not exists pre_stage text;     -- 마감 전 단계(되돌릴 때)

create or replace function cs_close(sid bigint) returns boolean
language plpgsql security definer set search_path to 'public' as $$
declare s cast_signal; r roles; cid bigint;
begin
  select * into s from cast_signal where id = sid;
  if s.id is null or s.role_id is null or s.stage <> 'confirmed' or s.status = 'rejected' then return false; end if;
  select * into r from roles where id = s.role_id;
  if r.id is null or r.stage not in ('dream','rumor') then return false; end if;
  select id into cid from candidates where role_id = r.id and cs_norm(name) = cs_norm(s.name) order by id limit 1;
  if cid is null then
    insert into candidates(role_id, name, person_id, kind, pick, pick_why, in_set)
    values (r.id, s.name, coalesce(s.person_id, (select id from people where cs_norm(name) = cs_norm(s.name) order by fans desc nulls last limit 1)), 'actor', 'seed', '공식 발표 배우', false);
    delete from notices where kind = 'fan_race' and topic_id = r.topic_id and created_at >= now() and body like s.name || ' 님이%';
  end if;
  update roles set pre_stage = stage, stage = 'cast', actor = s.name, announced_at = s.pub, close_sid = sid,
    events = coalesce(events,'[]'::jsonb) || jsonb_build_array(jsonb_build_object('d', to_char(s.pub at time zone 'Asia/Seoul','YYYY-MM-DD'), 't', '캐스팅 공식 발표: ' || s.name, 'news', s.news_id, 'sig', sid))
   where id = r.id;
  return true;
end $$;
revoke all on function cs_close(bigint) from public, anon, authenticated;

-- cs_match: nomatch도 다시 연결할 수 있게, 확정 보도가 배역에 붙으면 바로 마감
create or replace function cs_match(sid bigint) returns text
language plpgsql security definer set search_path to 'public' as $$
declare s cast_signal; tid text; rid bigint; wid bigint; pid bigint; n int; nm text; first boolean;
begin
  select * into s from cast_signal where id = sid; if s.id is null or s.status not in ('new','nomatch') then return s.status; end if;
  nm := cs_norm(s.name);
  select id into pid from people where cs_norm(name) = nm or nm = any(select cs_norm(x) from unnest(coalesce(aliases,'{}')) x) order by fans desc nulls last limit 1;
  select id into wid from work where cs_norm(title) = cs_norm(s.work) order by (year is null) desc, year desc nulls last limit 1;
  select t.id into tid from topics t
   where (cs_norm(t.title) = cs_norm(s.work) or cs_norm(t.work->>'title') = cs_norm(s.work)) and coalesce(t.auto->>'status','') <> 'pending'
   order by (t.closed_at is null) desc, t.season desc nulls last, t.created_at desc limit 1;
  if tid is not null then
    rid := s.role_id;
    if rid is not null and not exists(select 1 from roles where id = rid and topic_id = tid) then rid := null; end if;
    if rid is null and coalesce(s.ch,'') <> '' then
      select id into rid from roles where topic_id = tid and (cs_norm(ch) = cs_norm(s.ch) or cs_norm(orig) = cs_norm(s.ch) or cs_norm(ch) like '%' || cs_norm(s.ch) || '%') order by pos limit 1;
    end if;
    if rid is null then
      select count(distinct c.role_id), min(c.role_id) into n, rid from candidates c join roles r on r.id = c.role_id where r.topic_id = tid and cs_norm(c.name) = nm;
      if n <> 1 then rid := null; end if;
    end if;
  end if;
  update cast_signal set topic_id = tid, role_id = rid, work_id = coalesce(wid, work_id), person_id = coalesce(pid, person_id),
    status = case when tid is null then 'nomatch' when rid is null then 'new' when stage = 'confirmed' then 'new' else 'applied' end
   where id = sid;
  if rid is not null and s.stage in ('rumor','declined') then
    first := not exists(select 1 from cast_signal x where x.role_id = rid and cs_norm(x.name) = nm and x.stage = s.stage and x.id <> sid and x.status = 'applied');
    if s.stage = 'rumor' then update roles set rumor_at = least(coalesce(rumor_at, s.pub), s.pub) where id = rid and stage in ('dream','rumor'); end if;
    if first then
      update roles set events = coalesce(events,'[]'::jsonb) || jsonb_build_array(jsonb_build_object('d', to_char(s.pub at time zone 'Asia/Seoul','YYYY-MM-DD'), 't', s.name || case when s.stage = 'rumor' then ' 출연 검토 보도' else ' 출연 고사 보도' end, 'news', s.news_id)) where id = rid;
    end if;
  end if;
  if rid is not null and s.stage = 'confirmed' then perform cs_close(sid); end if;
  return (select status from cast_signal where id = sid);
end $$;

-- 판이 나중에 열리거나 승인된 작품의 신호를 다시 연결(매시간)
create or replace function cs_rematch(days int default 180) returns int
language plpgsql security definer set search_path to 'public' as $$
declare x record; k int := 0;
begin
  for x in select id from cast_signal where created_at > now() - make_interval(days => days)
             and (status = 'nomatch' or (status = 'new' and (role_id is null or stage = 'confirmed'))) order by pub loop
    perform cs_match(x.id); k := k + 1;
  end loop;
  return k;
end $$;
revoke all on function cs_rematch(int) from public, anon, authenticated;

-- 결과 발표: 이미 자동 마감된 배역도 발표(포인트, 알림)할 수 있게
create or replace function cast_reveal_run(rid bigint, nm text, ann timestamp with time zone, nid bigint DEFAULT NULL::bigint)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare r roles; t topics; cid bigint; prop uuid; tot numeric; mine numeric; sh numeric; mult numeric; rv int; rh int; vv int; hh int; fh timestamptz; post text; pid bigint; dd int; closed boolean;
begin
  select * into r from roles where id = rid; if r.id is null then raise exception '배역이 없어요'; end if;
  if exists(select 1 from cast_reveal where role_id = rid) then raise exception '이미 발표된 배역이에요'; end if;
  closed := r.stage = 'cast' and r.close_sid is not null;
  if r.stage = 'airing' or (r.stage = 'cast' and not closed) then raise exception '이미 발표된 배역이에요'; end if;
  if closed and cs_norm(r.actor) <> cs_norm(nm) then raise exception '이 배역은 % 배우로 마감돼 있어요', r.actor; end if;
  if closed then ann := least(ann, r.announced_at); end if;
  select * into t from topics where id = r.topic_id;
  select id, proposed_by into cid, prop from candidates where role_id = rid and cs_norm(name) = cs_norm(nm) order by id limit 1;
  if cid is null then
    select id into pid from people where cs_norm(name) = cs_norm(nm) order by fans desc nulls last limit 1;
    insert into candidates(role_id, name, person_id, kind, pick, pick_why, in_set) values (rid, nm, pid, 'actor', 'seed', '공식 발표 배우', false) returning id into cid;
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
    events = case when closed then events else coalesce(events,'[]'::jsonb) || jsonb_build_array(jsonb_build_object('d', to_char(ann at time zone 'Asia/Seoul','YYYY-MM-DD'), 't', '캐스팅 공식 발표: ' || nm, 'news', nid)) end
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
end $function$;

-- 오보로 넘기면 그 보도가 마감시킨 배역의 투표를 다시 엶
create or replace function admin_cast_skip(sid bigint, why text DEFAULT NULL::text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare r roles;
begin
  perform admin_check();
  update cast_signal set status = 'rejected', note = left(why,200) where id = sid;
  for r in select * from roles where close_sid = sid and stage = 'cast' and not exists(select 1 from cast_reveal c where c.role_id = roles.id) loop
    delete from candidates c where c.role_id = r.id and c.pick_why = '공식 발표 배우' and cs_norm(c.name) = cs_norm(r.actor) and not exists(select 1 from votes v where v.candidate_id = c.id);
    update roles set stage = coalesce(pre_stage,'dream'), actor = null, announced_at = null, close_sid = null, pre_stage = null,
      events = coalesce((select jsonb_agg(e) from jsonb_array_elements(events) e where coalesce(e->>'sig','') <> sid::text), '[]'::jsonb)
     where id = r.id;
  end loop;
end $$;

select cron.schedule('dc-cs-rematch', '19 * * * *', 'select public.cs_rematch()');
