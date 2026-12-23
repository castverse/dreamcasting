-- 432: 가상 유저 첫날 체험에서 찾은 검색 문제(12/23 David 승인)
-- 1) arc_find: 영어로 적었을 때 글자 몇 개만 겹치는 작품(변우석을 Byeon Woo-seok으로 찾으면 관계없는 미국 공연 포스터)이 섞이지 않게.
--    한글이 없는 검색어는 제목에 들어 있는 작품만(나머지는 화면이 TMDB에서 찾음). 배우 줄에 ex(이름, 별칭, 영문 이름과 맞음)를 붙임
-- 2) people_search: 영문 이름은 띄어쓰기와 붙임표를 가리지 않음(Son Ye jin, Byeon Wooseok)
-- 3) pick3_work_search: 지금 투표가 열린 판에만 이음(숨긴 판에 이어져 다른 작품이 열렸음). 투표가 없는 작품도 tid 없이 돌려줌
-- 4) work_near: 투표가 없는 작품을 고르면 이어 줄, 장르가 가장 가까운 열린 판 하나
create or replace function public.arc_find(q text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare s text := left(btrim(coalesce(q,'')), 40); n text; w jsonb; p jsonb; r jsonb; e text;
begin
  if char_length(s) < 1 then return jsonb_build_object('works','[]'::jsonb,'roles','[]'::jsonb,'people','[]'::jsonb); end if;
  n := dc_norm(s); e := replace(replace(replace(s,'\','\\'),'%','\%'),'_','\_');
  select jsonb_agg(jsonb_build_object('k',key,'t',title,'y',year,'p',poster) order by ex desc, pop desc nulls last) into w from
    (select key,title,year,poster,pop,(s_n = n) ex from ip_work where n <> '' and (strpos(s_n,n) > 0 or (char_length(n) >= 3 and strpos(s_ne,n) > 0)) and poster is not null order by (s_n = n) desc, pop desc nulls last limit 9) z;
  if w is null and char_length(s) >= 2 and s ~ '[가-힣]' then
    select jsonb_agg(jsonb_build_object('k',x->>'key','t',x->>'title','y',x->>'year','p',x->>'poster')) into w from jsonb_array_elements(work_search(s)->'works') x
      where (x->>'sc')::numeric >= .5 and char_length(dc_norm(x->>'title')) >= 2;
  end if;
  select jsonb_agg(jsonb_build_object('id',z.id,'n',z.name,'p',_arc_face(z.id)) || case when z.ex then '{"ex":1}'::jsonb else '{}'::jsonb end) into p from
    (select ps.id, ps.name, n <> '' and (strpos(dc_norm(ps.name), n) > 0 or strpos(dc_norm(pe.name_en), n) > 0 or exists (select 1 from unnest(pe.aliases) a where strpos(dc_norm(a), n) > 0)) ex
     from people_search(s) ps join people pe on pe.id = ps.id limit 9) z;
  if p is null and w is not null then
    select jsonb_agg(jsonb_build_object('id',z.id,'n',z.name,'p',z.profile,'cast',true) order by z.ord) into p from
      (select pe.id, pe.name, min(c.ord) ord, max(c.profile) profile from ip_cast c join people pe on pe.tmdb_id = c.tmdb_person and pe.merged_into is null and not coalesce(pe.blocked,false)
        where c.key = w->0->>'k' and dc_norm(w->0->>'t') = n and not exists (select 1 from person_screen ps where ps.person_id = pe.id and ps.status='hidden') group by 1,2 order by 3 limit 6) z;
  end if;
  select jsonb_agg(_arc_role_j(z.v) order by z.a desc, z.pos nulls last) into r from
    (select v, v.pos, (v.ch ilike '%'||e||'%') a from _arc_role_v v where v.ch ilike '%'||e||'%' or v.title ilike '%'||e||'%' or v.orig = s order by 3 desc, 2 nulls last limit 9) z;
  return jsonb_build_object('works',coalesce(w,'[]'),'roles',coalesce(r,'[]'),'people',coalesce(p,'[]'));
end $function$;

create or replace function public.people_search(q text)
 returns table(id bigint, name text, fans integer, cands integer) language sql stable security definer set search_path to 'public', 'extensions'
as $function$
  with k as (select btrim(q) q, lower(btrim(q)) l, public.ko_jamo(btrim(q)) j,
      case when btrim(q) ~ '^[\x20-\x7e]+$' and char_length(regexp_replace(lower(q), '[^a-z]', '', 'g')) >= 5 then regexp_replace(lower(q), '[^a-z]', '', 'g') end z)
  select p.id, p.name, p.fans, (select count(*)::int from candidates c where c.person_id = p.id)
  from people p, k
  where char_length(k.q) >= 1 and p.merged_into is null
    and not exists(select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
    and (p.name ilike '%' || k.q || '%'
      or exists(select 1 from unnest(p.aliases) a where a ilike '%' || k.q || '%')
      or (char_length(k.q) >= 3 and lower(coalesce(p.name_en, '')) like '%' || k.l || '%')
      or (k.z is not null and strpos(regexp_replace(lower(coalesce(p.name_en, '')), '[^a-z]', '', 'g'), k.z) > 0)
      or (char_length(k.q) >= 3 and k.q ~ '[가-힣]' and p.name_j is not null
          and extensions.levenshtein(left(p.name_j, 60), left(k.j, 60)) <= greatest(1, char_length(k.j) / 4)))
  order by (p.name = k.q or k.q = any(p.aliases)) desc, (p.name ilike '%' || k.q || '%') desc, (p.tmdb_id is not null) desc, 4 desc, 3 desc, p.pop desc nulls last limit 20 $function$;

create or replace function public.pick3_work_search(q text)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  with ot as (select t.id, t.title, t.work, t.buzz from topics t where t.closed_at is null and t.opens_at <= now() and now() < t.closes_at
      and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false)),
  tk as (select ot.id tid, topic_tmdb_key(ot.work) k from ot),
  nq as (select dc_norm(left(btrim(coalesce(q,'')), 40)) n),
  a as (select 'topic:'||ot.id key, ot.id tid, ot.title, ot.work->>'poster' img, 1000 + coalesce(ot.buzz,0) s from ot, nq
        where nq.n <> '' and (strpos(dc_norm(ot.title), nq.n) > 0 or (char_length(nq.n) >= 3 and strpos(dc_norm(ot.work->>'original'), nq.n) > 0)) and coalesce(ot.work->>'poster','') <> ''),
  b as (select n.key, (select tid from tk where tk.k = n.key limit 1) tid, n.title, n.poster img, n.pop s from now_titles n, nq
        where nq.n <> '' and strpos(dc_norm(n.title), nq.n) > 0 and coalesce(n.poster,'') <> '' and not now_title_skip(n.title, n.status, n.day)),
  c as (select distinct on (o.tkey) o.tkey key, (select tid from tk where tk.k = o.tkey limit 1) tid, coalesce(o.title_ko, o.title) title, o.poster img, 200 - o.rank s
        from ott_top10 o, nq where nq.n <> '' and o.tkey is not null and coalesce(o.poster,'') <> ''
          and (strpos(dc_norm(o.title_ko), nq.n) > 0 or strpos(dc_norm(o.title), nq.n) > 0) order by o.tkey, o.week desc),
  e as (select w.key, (select tid from tk where tk.k = w.key limit 1) tid, w.title, w.poster img, w.s from
        (select w.key, w.title, w.poster, least(coalesce(w.pop,0), 300) * .3 + case when w.s_n = nq.n or w.s_ne = nq.n then 400 else 0 end s from ip_work w, nq
          where nq.n <> '' and (strpos(w.s_n, nq.n) > 0 or (char_length(nq.n) >= 3 and strpos(w.s_ne, nq.n) > 0)) and coalesce(w.poster,'') <> '' order by 4 desc limit 12) w),
  u as (select * from a union all select * from b union all select * from c union all select * from e),
  d as (select distinct on (coalesce(tid, key)) * from u order by coalesce(tid, key), s desc),
  top as (select * from d order by (tid is not null) desc, s desc limit 12)
  select coalesce(jsonb_agg(jsonb_build_object('key',key,'tid',tid,'title',title,'img',img) order by (tid is not null) desc, s desc), '[]') from top
$function$;

create or replace function public.work_near(p_key text)
 returns text language sql stable security definer set search_path to 'public'
as $function$
  with m(a, b) as (values ('Action & Adventure','{액션,모험}'::text[]), ('Sci-Fi & Fantasy','{SF,판타지}'::text[]), ('War & Politics','{전쟁}'::text[])),
  w as (select coalesce((select array_agg(distinct x) from unnest(k.genres) g left join m on m.a = g cross join lateral unnest(coalesce(m.b, array[g])) x), '{}') g,
      '애니메이션' = any(k.genres) or k.grp && array['anime_live','game_live'] ani, k.lang from ip_work k where k.key = p_key),
  t as (select t.id, t.cat, coalesce(t.buzz,0) buzz, (select i.lang from ip_work i where i.key = topic_tmdb_key(t.work)) lang,
      coalesce((select array_agg(distinct x) from jsonb_array_elements_text(case when jsonb_typeof(t.work->'genres') = 'array' then t.work->'genres' else '[]' end) g left join m on m.a = g cross join lateral unnest(coalesce(m.b, array[g])) x), '{}') g
    from topics t where t.closed_at is null and t.opens_at <= now() and now() < t.closes_at and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false)
      and exists (select 1 from roles r where r.topic_id = t.id and r.slot is not null and r.stage in ('dream','rumor') and (select count(*) from candidates c where c.role_id = r.id and c.in_set and c.person_id is not null) >= 4))
  select t.id from w, t
    where (w.ani and t.cat = 'ip2live') or t.g && w.g
    -- 만화, 애니, 게임 원작은 실사화 판 먼저. 그 밖에는 겹치는 장르(두 개까지, 드라마는 거의 모두에 있어 작게)와 같은 언어권
    order by (case when w.ani and t.cat = 'ip2live' then 10 else 0 end)
      + least(2, (select count(*) from unnest(t.g) x where x = any(w.g) and x <> '드라마')) + case when '드라마' = any(t.g) and '드라마' = any(w.g) then .1 else 0 end
      + case when t.lang = w.lang then 1.5 else 0 end desc, t.buzz desc, t.id limit 1
$function$;
revoke all on function public.work_near(text) from public;
grant execute on function public.work_near(text) to anon, authenticated;
