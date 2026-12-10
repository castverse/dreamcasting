-- 12/9 David: "알고 계셨나요"에 같은 내용 반복 금지, 다양한 사실
-- 1) 확정 소식은 기사 단위가 아니라 사건(종류 + 작품 제목) 단위로 하나만. 다른 기사 제목의 덧붙은 정보(… 뒤) 하나를 괄호로. 같은 사건 기사 id는 item.dups로(화면 소식 줄에서도 뺌)
-- 2) 요약 끝 "요.요." 중복 고침(첫 문장만 정확히 자름)
-- 3) 출연 기록(credit)이 없는 배우도 프로필 필모에서 데뷔, 많이 본 출연작, 평점 높은 출연작, 드라마와 영화 수, 가장 바빴던 해
create or replace function public.person_news_facts(nm text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with base as (
    select n.id, n.url, n.kind, n.title, n.source, n.pub, n.media, n.thumb, n.summary, n.tids, n.names,
      (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'open', t.closed_at is null and (t.closes_at is null or t.closes_at > now()))), '[]'::jsonb) from topics t where t.id = any(n.tids)) topics
    from news_item n
    where not n.hidden and n.pub > now() - interval '60 days' and nm = any(n.names)
  ),
  aw as (
    select 'award' kind, case when a.year is null or a.award ~ a.year::text then '' else a.year || '년 ' end || a.award || ' 수상' || coalesce(', 《' || a.work || '》', '') t,
      coalesce(b.pub, a.created_at) d, to_jsonb(b) item, 'aw:' || coalesce(a.award, '') || coalesce(a.year::text, '') ek, null::text extra
    from award_news a left join base b on b.id = a.news_id
    where a.ok and a.name = nm and a.created_at > now() - interval '60 days'
  ),
  ev0 as (
    select b.*, coalesce(substring(regexp_replace(b.summary, '\s+', ' ', 'g') from '^(.*?[요다]\.)'), regexp_replace(b.summary, '\s+', ' ', 'g')) s1,
      cs_norm(coalesce(substring(b.title || ' ' || b.summary from '[''‘"“《<]([^''’"”》>]{1,40})[''’"”》>]'), left(b.title, 12))) wk,
      nullif(btrim(regexp_replace(split_part(replace(b.title, '...', '…'), '…', 2), '\s*·\s*', ', ', 'g')), '') tail
    from base b
    where b.summary is not null and (
      (b.kind = 'cast' and (b.title || b.summary) ~ '(캐스팅|출연을? 확정|확정|낙점|합류)' and (b.title || b.summary) !~ '(검토|물망|제안|고심|논의|협의|긍정|타진|유력)')
      or (b.kind = 'release' and (b.title || b.summary) ~ '(첫 방송|첫방|개봉|공개)' and (b.title || b.summary) ~ '(확정|일 |월 |예정)'))
  ),
  ev as (
    select distinct on (e.kind, e.wk) e.kind, e.s1 t, e.pub d, to_jsonb(e) - 's1' - 'wk' - 'tail' || jsonb_build_object('dups', (select jsonb_agg(x.id) from ev0 x where x.kind = e.kind and x.wk = e.wk)) item, e.kind || ':' || e.wk ek,
      (select x.tail from ev0 x where x.kind = e.kind and x.wk = e.wk and x.tail is not null and length(x.tail) <= 40 order by length(x.tail) desc limit 1) extra
    from ev0 e order by e.kind, e.wk, length(e.s1) desc, e.pub desc
  ),
  allf as (select * from aw union all select * from ev)
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 't', t || case when extra is not null and length(extra) <= 60 then ' (' || extra || ')' else '' end, 'd', d, 'item', item) order by d desc), '[]'::jsonb)
  from (select distinct on (ek) * from allf order by ek, d desc) z
$$;

create or replace function public._person_profile_trivia(p people) returns jsonb language sql stable set search_path to 'public' as $$
  with w as (
    select e->>'title' title, nullif(e->>'year','') yr, case when coalesce(e->>'chk','') <> '' then e->>'chk' when coalesce(e->>'ch','') ~ '[A-Za-z/]' then null else e->>'ch' end ch, coalesce((e->>'votes')::int, 0) votes, coalesce((e->>'rating')::numeric, 0) rating,
      case when e->>'type' = '영화' then 'movie' else 'tv' end med, (e->>'id')::bigint id, e->>'type' typ
    from jsonb_array_elements(coalesce(p.profile->'works', '[]'::jsonb)) e
    where e->>'nf' is null and coalesce(e->>'ch','') !~* '^(self|himself|herself|본인)$'
  ),
  past as (select * from w where yr is not null and yr::int <= extract(year from now())::int),
  mv as (select * from past where votes >= 15 order by votes desc limit 1),
  hr as (select * from past where votes >= 15 and title not in (select title from mv) order by rating desc, votes desc limit 1),
  busy as (select yr, count(*) n from past group by yr having count(*) >= 3 order by count(*) desc, yr desc limit 1),
  mix as (select count(*) filter (where typ = '드라마') d, count(*) filter (where typ = '영화') m from past)
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('i','film','t', format('%s년 첫 연기 출연, 지금까지 연기 출연작은 %s편이에요', p.profile->>'first_year', p.profile->>'n_works')) x
      where (p.profile->>'first_year') is not null and coalesce((p.profile->>'n_works')::int, 0) > 0
    union all
    select jsonb_build_object('i','chart','t', format('시청자 평가가 가장 많이 모인 출연작은 《%s》(%s)%s', title, yr, coalesce(', ' || nullif(ch,'') || ' 역이에요', '이에요')),
      'l', jsonb_build_array(jsonb_build_object('w', jsonb_build_array(med, id), 'n', title))) from mv
    union all
    select jsonb_build_object('i','star','t', format('평점이 가장 높은 출연작은 《%s》, %s점이에요', title, rating),
      'l', jsonb_build_array(jsonb_build_object('w', jsonb_build_array(med, id), 'n', title))) from hr where rating >= 7
    union all
    select jsonb_build_object('i','genre','t', format('드라마 %s편, 영화 %s편에 출연했어요', d, m)) from mix where d > 0 and m > 0
    union all
    select jsonb_build_object('i','ticket','t', format('%s년에만 %s편에 출연한, 가장 바빴던 해예요', yr, n)) from busy
  ) z
$$;

do $$ declare d text; begin
  d := pg_get_functiondef('public.person_trivia'::regproc);
  if d ~ '_person_profile_trivia' then return; end if;
  d := replace(d, E'  return r;\nend', E'  -- 12/9: 프로필 필모 사실을 더해 다양하게(같은 문장은 한 번만)\n  r := r || coalesce((select jsonb_agg(e) from jsonb_array_elements(_person_profile_trivia(p)) e where not exists(select 1 from jsonb_array_elements(r) o where o->>''t'' = e->>''t'')), ''[]''::jsonb);\n  return r;\nend');
  if d !~ '_person_profile_trivia' then raise exception 'person_trivia patch failed'; end if;
  execute d;
end $$;
