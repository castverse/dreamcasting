-- 285 같은 배우가 한글 표기만 달리 두 줄인 people 합치기(12/11 David 승인) + 비슷한 표기로 찾아도 그 배우가 나오게
-- people_merge(keep, dup): dup을 가리키는 모든 참조를 keep으로 옮기고(같은 배역에 둘 다 후보면 dup 후보는 그대로 숨김 상태로 둠),
--   dup 이름과 별칭을 keep의 aliases에 넣고, dup은 지우지 않고 merged_into = keep으로 표시(검색과 추천에서 빠짐). 서버 전용
-- 검색: people_search는 이름, 별칭, 영문 이름 포함 검색에 더해 자모 거리(ko_jamo + levenshtein)로 비슷한 표기도 찾음
--   (애슈턴 커처 / 애쉬튼 커쳐, 재러드 레토 / 자레드 레토, 러네이 젤위거 / 르네 젤위거). people_suggest도 합쳐진 줄은 뺌
alter table people add column if not exists merged_into bigint references people(id) on delete set null;

create or replace function people_merge(p_keep bigint, p_dup bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare k people; d people; f record; n int; moved jsonb := '{}'::jsonb; t text;
begin
  select * into k from people where id = p_keep; select * into d from people where id = p_dup;
  if k.id is null or d.id is null or k.id = d.id then raise exception 'bad ids'; end if;
  -- 후보: 같은 배역에 keep 후보가 없으면 dup 후보를 keep으로(이름도 keep 표기로)
  update candidates c set person_id = k.id, name = k.name
   where c.person_id = d.id and not exists (select 1 from candidates x where x.role_id = c.role_id and (x.person_id = k.id or x.name = k.name));
  get diagnostics n = row_count; moved := moved || jsonb_build_object('candidates', n);
  update roles set orig = k.name where orig = d.name;
  -- 나머지 참조(외래 키 전부, candidates 제외). 고유 키에 걸리는 줄은 하나씩 옮기고 걸리면 dup에 남김
  for f in select c.conrelid::regclass::text tbl, a.attname col from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
           where c.contype = 'f' and c.confrelid = 'public.people'::regclass and c.conrelid <> 'public.candidates'::regclass and c.conrelid <> 'public.people'::regclass loop
    begin
      execute format('update %s set %I = $1 where %I = $2', f.tbl, f.col, f.col) using k.id, d.id;
      get diagnostics n = row_count;
    exception when unique_violation then
      n := 0;
      for t in execute format('select ctid::text from %s where %I = $1', f.tbl, f.col) using d.id loop
        begin execute format('update %s set %I = $1 where ctid = $2::tid', f.tbl, f.col) using k.id, t; n := n + 1;
        exception when unique_violation then null; end;
      end loop;
    end;
    if n > 0 then moved := moved || jsonb_build_object(f.tbl || '.' || f.col, n); end if;
  end loop;
  update people set aliases = (select array_agg(distinct a) from unnest(coalesce(k.aliases, '{}') || d.name || coalesce(d.aliases, '{}')) a where a is not null and btrim(a) <> '' and a <> k.name),
         name_en = coalesce(k.name_en, d.name_en), fans = (select count(*) from fan_follows where person_id = k.id)
   where id = k.id;
  update people set merged_into = k.id where id = d.id;
  delete from tmdb_cache where tmdb_cache.k in ('orig:' || d.name, 'orig:' || k.name);
  return jsonb_build_object('keep', k.name, 'dup', d.name, 'moved', moved);
end $$;
revoke all on function people_merge(bigint, bigint) from public, anon, authenticated;

create or replace function public.people_search(q text)
 returns table(id bigint, name text, fans integer, cands integer) language sql stable security definer set search_path to 'public', 'extensions' as $function$
  with k as (select btrim(q) q, lower(btrim(q)) l, public.ko_jamo(btrim(q)) j)
  select p.id, p.name, p.fans, (select count(*)::int from candidates c where c.person_id = p.id)
  from people p, k
  where char_length(k.q) >= 1 and p.merged_into is null
    and (p.name ilike '%' || k.q || '%'
      or exists(select 1 from unnest(p.aliases) a where a ilike '%' || k.q || '%')
      or (char_length(k.q) >= 3 and lower(coalesce(p.name_en, '')) like '%' || k.l || '%')
      or (char_length(k.q) >= 3 and k.q ~ '[가-힣]' and p.name_j is not null
          and extensions.levenshtein(left(p.name_j, 60), left(k.j, 60)) <= greatest(1, char_length(k.j) / 4)))
  order by (p.name = k.q or k.q = any(p.aliases)) desc, (p.name ilike '%' || k.q || '%') desc, (p.tmdb_id is not null) desc, 4 desc, 3 desc, p.pop desc nulls last limit 20 $function$;

create or replace function public.people_suggest(q text, lim integer default 6)
 returns table(id bigint, name text, name_en text, tmdb_id bigint, hint text, exact boolean, dist integer) language sql stable security definer set search_path to 'public', 'extensions' as $function$
  with k as (select btrim(q) q, public.ko_jamo(btrim(q)) j, lower(btrim(q)) l),
  c as (
    select p.*, (p.name = k.q or k.q = any(p.aliases) or lower(coalesce(p.name_en,'')) = k.l) ex,
      least(extensions.levenshtein(left(p.name_j,60), left(k.j,60)),
            case when p.name_en is not null then extensions.levenshtein(left(lower(p.name_en),60), left(k.l,60)) else 99 end) d,
      (p.name like k.q||'%' or lower(coalesce(p.name_en,'')) like k.l||'%'
        or exists(select 1 from unnest(p.aliases) a where lower(a) like k.l||'%')
        or (char_length(k.q) >= 2 and (p.name like '%'||k.q||'%' or exists(select 1 from unnest(p.aliases) a where lower(a) like '%'||k.l||'%')))) pre
    from people p, k
    where char_length(k.q) >= 1 and not coalesce(p.blocked,false) and p.merged_into is null and (p.acted or 'actor' = any(p.kinds) or p.tmdb_id is not null))
  select c.id, c.name, c.name_en, c.tmdb_id,
    (select w.title from credit x join work w on w.id = x.work_id where x.person_id = c.id and w.year is not null order by w.year desc limit 1),
    c.ex, c.d
  from c, k
  where c.ex or c.pre or c.d <= greatest(1, char_length(k.j)/3)
  order by c.ex desc, c.pre desc, c.d, (c.tmdb_id is not null) desc, c.pop desc nulls last
  limit least(greatest(lim,1),10) $function$;
-- 적용 기록(12/11 David 승인): backup_table people, candidates, cast_pool, roles 뒤
--   people_merge(144, 3078) 애쉬튼 커쳐 <- 애슈턴 커처, people_merge(7321, 3324) 르네 젤위거 <- 러네이 젤위거, people_merge(7461, 3591) 자레드 레토 <- 재러드 레토
--   (남기는 쪽은 TMDB 번호가 있고 TMDB 한국어 표기와 같은 줄). cast_pool의 위키데이터 중복 줄(4718, 4102, 4408)은 blocked=true로 숨기고 이름을 남는 줄 aka에
