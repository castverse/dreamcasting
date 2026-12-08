-- 209 (12/8): 207, 208에서 실제 발표 배우를 후보로 넣을 때 kind 'actual'을 썼는데 candidates.kind, pick 제약에 없음
--   kind actor, pick seed(recommend가 지우지 않음), pick_why '공식 발표 배우'로 표시. 되돌릴 때도 pick_why로 찾음
-- cs_norm: 전각, 단위 문자(㎐ 등)를 NFKC로 풀어 "183㎐"와 "183Hz"를 같은 제목으로 봄
create or replace function cs_norm(s text) returns text language sql immutable as $f$
  select regexp_replace(lower(regexp_replace(normalize(coalesce(s,''), NFKC), '\([^)]*\)', '', 'g')), '[^가-힣a-z0-9぀-ヿ一-鿿]', '', 'g') $f$;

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
