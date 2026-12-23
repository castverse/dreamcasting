-- 432 되돌리기: 이전 정의로
create or replace function public.arc_find(q text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare s text := left(btrim(coalesce(q,'')), 40); n text; w jsonb; p jsonb; r jsonb; e text;
begin
  if char_length(s) < 1 then return jsonb_build_object('works','[]'::jsonb,'roles','[]'::jsonb,'people','[]'::jsonb); end if;
  n := dc_norm(s); e := replace(replace(replace(s,'\','\\'),'%','\%'),'_','\_');
  select jsonb_agg(jsonb_build_object('k',key,'t',title,'y',year,'p',poster) order by ex desc, pop desc nulls last) into w from
    (select key,title,year,poster,pop,(s_n = n) ex from ip_work where n <> '' and (strpos(s_n,n) > 0 or (char_length(n) >= 3 and strpos(s_ne,n) > 0)) and poster is not null order by (s_n = n) desc, pop desc nulls last limit 9) z;
  if w is null and char_length(s) >= 2 then
    select jsonb_agg(jsonb_build_object('k',x->>'key','t',x->>'title','y',x->>'year','p',x->>'poster')) into w from jsonb_array_elements(work_search(s)->'works') x where (x->>'sc')::numeric >= .5;
  end if;
  select jsonb_agg(jsonb_build_object('id',z.id,'n',z.name,'p',_arc_face(z.id)) ) into p from (select id,name from people_search(s) limit 9) z;
  if p is null and w is not null then
    select jsonb_agg(jsonb_build_object('id',z.id,'n',z.name,'p',z.profile,'cast',true) order by z.ord) into p from
      (select pe.id, pe.name, min(c.ord) ord, max(c.profile) profile from ip_cast c join people pe on pe.tmdb_id = c.tmdb_person and pe.merged_into is null and not coalesce(pe.blocked,false)
        where c.key = w->0->>'k' and dc_norm(w->0->>'t') = n and not exists (select 1 from person_screen ps where ps.person_id = pe.id and ps.status='hidden') group by 1,2 order by 3 limit 6) z;
  end if;
  select jsonb_agg(_arc_role_j(z.v) order by z.a desc, z.pos nulls last) into r from
    (select v, v.pos, (v.ch ilike '%'||e||'%') a from _arc_role_v v where v.ch ilike '%'||e||'%' or v.title ilike '%'||e||'%' or v.orig = s order by 3 desc, 2 nulls last limit 9) z;
  return jsonb_build_object('works',coalesce(w,'[]'),'roles',coalesce(r,'[]'),'people',coalesce(p,'[]'));
end $$;

CREATE OR REPLACE FUNCTION public.people_search(q text)
 RETURNS TABLE(id bigint, name text, fans integer, cands integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  with k as (select btrim(q) q, lower(btrim(q)) l, public.ko_jamo(btrim(q)) j)
  select p.id, p.name, p.fans, (select count(*)::int from candidates c where c.person_id = p.id)
  from people p, k
  where char_length(k.q) >= 1 and p.merged_into is null
    and not exists(select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
    and (p.name ilike '%' || k.q || '%'
      or exists(select 1 from unnest(p.aliases) a where a ilike '%' || k.q || '%')
      or (char_length(k.q) >= 3 and lower(coalesce(p.name_en, '')) like '%' || k.l || '%')
      or (char_length(k.q) >= 3 and k.q ~ '[가-힣]' and p.name_j is not null
          and extensions.levenshtein(left(p.name_j, 60), left(k.j, 60)) <= greatest(1, char_length(k.j) / 4)))
  order by (p.name = k.q or k.q = any(p.aliases)) desc, (p.name ilike '%' || k.q || '%') desc, (p.tmdb_id is not null) desc, 4 desc, 3 desc, p.pop desc nulls last limit 20 $function$;

create or replace function public.pick3_work_search(q text)
returns jsonb language sql stable security definer set search_path = public as $$
  with tk as (select t.id tid, topic_tmdb_key(t.work) k from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now())),
  a as (select 'topic:'||t.id key, t.id tid, t.title, t.work->>'poster' img, coalesce(t.buzz,0) s from topics t
        where length(trim(coalesce(q,''))) >= 1 and t.closed_at is null and t.title ilike '%'||q||'%' and coalesce(t.work->>'poster','') <> ''),
  b as (select n.key, (select tid from tk where tk.k = n.key limit 1) tid, n.title, n.poster img, n.pop s from now_titles n
        where length(trim(coalesce(q,''))) >= 1 and n.title ilike '%'||q||'%' and coalesce(n.poster,'') <> '' and not now_title_skip(n.title, n.status, n.day)),
  c as (select distinct on (o.tkey) o.tkey key, (select tid from tk where tk.k = o.tkey limit 1) tid, coalesce(o.title_ko, o.title) title, o.poster img, 200 - o.rank s
        from ott_top10 o where length(trim(coalesce(q,''))) >= 1 and o.tkey is not null and coalesce(o.poster,'') <> ''
          and (o.title_ko ilike '%'||q||'%' or o.title ilike '%'||q||'%') order by o.tkey, o.week desc),
  u as (select * from a union all select * from b union all select * from c),
  d as (select distinct on (coalesce(tid, key)) * from u order by coalesce(tid, key), s desc),
  top as (select * from d order by s desc limit 12)
  select coalesce(jsonb_agg(jsonb_build_object('key',key,'tid',tid,'title',title,'img',img) order by s desc), '[]') from top
$$;

drop function if exists public.work_near(text);
