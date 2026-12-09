-- 239 새 후보 5명이 배역마다 달라지게(12/9 David: 다른 배역에도 같은 새 후보가 계속 나옴)
-- 예전: 같은 권역, 같은 성별 배우를 인기순 30명만 뽑아 AI에 넘김 → 배역이 달라도 같은 30명, AI는 유저 취향(전에 고른 배우)만 보고 같은 5명
-- 바꿈: 권역, 성별로 거른 인기 상위 400명 안에서 배역 맞춤 점수로 30명을 고름
--   장르: 이 작품 장르와 같은 장르 작품에서 주요 배역(출연 순서 5번째 안)을 맡은 횟수(최대 4편, 편당 10점)
--   나이: 원작 배우가 이 작품을 찍을 때 나이와 지금 나이가 가까울수록(최대 30점, 원작 배우나 연도를 모르면 0)
--   인기: 최대 30점으로 줄임(예전엔 그대로 더해 인기 배우가 늘 위)
--   유저 취향: 최애 +40, 전에 고른 배우 +15(예전 60, 30)
--   반복 줄이기: 지난 7일 이 유저의 다른 배역 새 후보에 이미 나온 배우는 한 번에 -35
--   배역마다 다른 작은 흔들림(0~14점)
-- AI에 넘기는 배역 정보에 원작 배우, 작품 연도, 장르, 원작 배우의 당시 나이, 배역 요약, 이미 다른 배역에 추천한 배우 목록을 더함
-- 예전 캐시(239 이전에 만든 새 후보)는 쓰지 않음
-- 한국판(kr) 풀은 출연작 중 한국어 작품이 더 많은 배우만(풀 데이터에 region kr로 잘못 들어간 일본, 미국 배우가 섞여 나왔음). 원작 배우 id가 없으면 이름으로 태어난 해를 찾음
create or replace function public.buddy_addcands_src(p_owner uuid, p_rid bigint)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare r roles; t topics; reg text; c jsonb; wy int; ob int; tb int; g text[]; recent text[]; summ text;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into r from roles where id = p_rid;
  if r.id is null or r.stage not in ('dream','rumor') or not role_open(r.id) then return null; end if;
  select * into t from topics where id = r.topic_id;
  select items into c from buddy_addcands where owner = p_owner and role_id = p_rid and at > greatest(now() - interval '7 days', timestamptz '2026-12-09 21:10:00+00');
  if c is not null then return jsonb_build_object('cached', c); end if;
  reg := coalesce(('{"k2us":"intl","k2cn":"cn","k2tw":"tw","k2hk":"hk","k2jp":"jp","us2k":"kr","jp2k":"kr"}'::jsonb) ->> t.cat, t.work->>'region', 'kr');
  wy := nullif(substring(coalesce(t.work->>'year','') from '^\d{4}'), '')::int;
  select extract(year from pe.birth)::int into ob from people pe where pe.id = r.orig_pid;
  if ob is null and r.orig is not null then select extract(year from pe.birth)::int into ob from people pe where cs_norm(pe.name) = cs_norm(r.orig) and pe.birth is not null limit 1; end if;
  if wy is not null and ob is not null then tb := extract(year from now())::int - (wy - ob); end if;
  select array(select jsonb_array_elements_text(coalesce(t.work->'genres', '[]'::jsonb))) into g;
  select array_agg(distinct cs_norm(x->>'name')) into recent
    from buddy_addcands b, jsonb_array_elements(b.items) x where b.owner = p_owner and b.role_id <> p_rid and b.at > now() - interval '7 days';
  select b.brief->>'summary' into summ from role_brief_ai b where b.role_id = p_rid order by b.at desc limit 1;
  return jsonb_build_object(
    'role', jsonb_build_object('id', r.id, 'ch', r.ch, 'descr', r.descr, 'age', r.age_hint, 'work', t.title, 'cat', t.cat,
      'orig_actor', r.orig, 'work_year', wy, 'genres', to_jsonb(g), 'orig_age_then', case when wy is not null and ob is not null then wy - ob end,
      'summary', summ, 'already_suggested_elsewhere', coalesce(to_jsonb(recent), '[]'::jsonb)),
    'existing', (select coalesce(jsonb_agg(name), '[]') from candidates where role_id = r.id),
    'pool', (select coalesce(jsonb_agg(x order by sc desc), '[]') from (
      select jsonb_build_object('id', p.id, 'name', p.name, 'born', b0,
        'works', (select coalesce(jsonb_agg(w->>'title' || coalesce(' (' || nullif(w->>'year','') || ')', '')), '[]') from (select w from jsonb_array_elements(coalesce(pe.profile->'works','[]')) w order by coalesce((w->>'votes')::int, 0) desc limit 4) ww),
        'genre_hits', gh, 'fan', fan, 'picked_before', pk) x,
        least(coalesce(p.pop, 0), 100) * 0.3
        + least(gh, 4) * 10
        + case when tb is not null and b0 is not null then greatest(0, 30 - 3 * abs(b0 - tb)) else 0 end
        + case when fan then 40 else 0 end + case when pk then 15 else 0 end
        - case when cs_norm(p.name) = any(coalesce(recent, '{}')) then 35 else 0 end
        + (abs(hashtext(r.id::text || ':' || p.id::text)) % 15) sc
      from (select p.*, extract(year from coalesce(p.birth, pe0.birth))::int b0
              from cast_pool p left join people pe0 on pe0.id = p.person_id
             where p.kind = 'actor' and not coalesce(p.blocked, false) and p.died is null and p.person_id is not null and not coalesce(pe0.blocked, false)
               and (p.region = reg or reg = any(coalesce(p.regions, '{}')))
               and (case when reg in ('kr','intl') then p.name ~ '[가-힣]' else p.name ~ '^[가-힣A-Za-z0-9 .''-]+$' or p.name ~ '[一-鿿ぁ-ヿ]' end)
               and (r.gender is null or p.gender = r.gender)
               and (reg <> 'kr' or p.tmdb_id is null or coalesce((select sum(case when w.lang = 'ko' then 1 else -1 end) from ip_cast ic join ip_work w on w.key = ic.key where ic.tmdb_person = p.tmdb_id), 0) >= 0)
               and not exists(select 1 from candidates c3 where c3.role_id = r.id and (c3.person_id = p.person_id or cs_norm(c3.name) = cs_norm(p.name)))
             order by coalesce(p.pop, 0) desc limit 400) p
      left join people pe on pe.id = p.person_id
      cross join lateral (select count(distinct w.key)::int gh from ip_cast ic join ip_work w on w.key = ic.key
                           where p.tmdb_id is not null and ic.tmdb_person = p.tmdb_id and ic.ord <= 5 and coalesce(array_length(g, 1), 0) > 0 and w.genres && g) gg
      cross join lateral (select exists(select 1 from fan_follows f where f.user_id = p_owner and f.person_id = p.person_id) fan,
                                 exists(select 1 from votes v join candidates c2 on c2.id = v.candidate_id where v.user_id = p_owner and (c2.person_id = p.person_id or c2.name = p.name)) pk) u
      order by sc desc limit 30) z));
end $function$;
