-- 380 아카이브 도감(12/21 David): 작품, 배우, 배역을 찾아보는 읽기 함수. 공개 사실과 배역 소개만(득표, 순위, 유저별 선호 없음. arc_mine만 본인 기록)
create or replace function public._arc_ini(n text) returns text language sql immutable set search_path to 'public' as $$
  select case when n ~ '^[가-힣]' then substr('ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ', (ascii(left(n,1)) - 44032) / 588 + 1, 1) else 'A-Z' end $$;

create or replace function public._arc_skip(g text[]) returns boolean language sql immutable set search_path to 'public' as $$
  select coalesce(g && array['Talk','News','Reality','Kids'], false) $$;

-- 화면에 쓰는 장르 이름 하나에 TMDB 장르 여러 개
create or replace function public._arc_gen(g text) returns text[] language sql immutable set search_path to 'public' as $$
  select case g when '액션' then array['액션','Action & Adventure','모험'] when 'SF, 판타지' then array['SF','판타지','Sci-Fi & Fantasy'] when '스릴러' then array['스릴러','미스터리','범죄'] when '역사' then array['역사','전쟁','War & Politics'] else array[g] end $$;

-- 도감에 올릴 배역: 공개된 판의 배역, 실존 인물(실화) 제외, 같은 작품의 여러 판은 하나로
create or replace view public._arc_role_v as
  select distinct on (coalesce(topic_tmdb_key(t.work), t.title), regexp_replace(regexp_replace(r.ch, '\s*\(.*\)$', ''), '\s+', '', 'g'))
    r.id, r.ch, r.orig, r.orig_pid, r.rtype, r.pos, r.topic_id tid, t.title, t.cat, coalesce(t.work->>'year','') y, t.work->>'poster' poster, topic_tmdb_key(t.work) wkey,
    (t.closed_at is null and t.opens_at <= now() and now() < t.closes_at and r.slot is not null and r.stage in ('dream','rumor')) op
  from roles r join topics t on t.id = r.topic_id
  where r.slot is not null and coalesce(t.opens_at, now()) <= now() and coalesce(t.auto->>'status','approved') = 'approved' and not coalesce(t.auto ? 'hide', false) and t.cat <> 'bio'
    and not exists (select 1 from people o where o.id = r.orig_pid and (coalesce(o.blocked, false) or exists (select 1 from person_screen s where s.person_id = o.id and s.status = 'hidden')))
  order by coalesce(topic_tmdb_key(t.work), t.title), regexp_replace(regexp_replace(r.ch, '\s*\(.*\)$', ''), '\s+', '', 'g'),
    (t.closed_at is null and t.closes_at > now()) desc, (r.rtype is not null) desc, r.id;
revoke all on public._arc_role_v from public, anon, authenticated;

create or replace function public._arc_face(p bigint) returns text language sql stable set search_path to 'public' as $$
  select c.profile from people x join ip_cast c on c.tmdb_person = x.tmdb_id where x.id = p and c.profile is not null limit 1 $$;

create or replace function public._arc_meta_calc() returns jsonb language sql stable security definer set search_path to 'public' as $$
  with w as (select year, lang from ip_work where poster is not null and year between 1950 and extract(year from now())::int and not _arc_skip(genres)),
  p as (select _arc_ini(p.name) i, p.region from people p where p.merged_into is null and not coalesce(p.blocked, false)
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
        and exists (select 1 from ip_cast c where c.tmdb_person = p.tmdb_id and c.profile is not null)),
  r as (select rtype from _arc_role_v)
  select jsonb_build_object('works', (select count(*) from w), 'people', (select count(*) from p), 'roles', (select count(*) from r),
    'years', (select jsonb_agg(jsonb_build_array(year, n) order by year) from (select year, count(*) n from w group by 1) a),
    'inis', (select jsonb_object_agg(i, n) from (select i, count(*) n from p group by 1) b),
    'types', (select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from r where rtype is not null group by 1) c)) $$;

-- 도감 편수와 연도, 첫 글자, 유형별 개수는 하루 한 번 계산해 둠(처음 계산이 1.7초)
create table if not exists public.arc_cache (k text primary key, v jsonb not null, at timestamptz not null default now());
alter table public.arc_cache enable row level security;
revoke all on public.arc_cache from anon, authenticated;
create or replace function public.arc_meta_refresh() returns void language sql security definer set search_path to 'public' as $$
  insert into arc_cache(k, v, at) values ('meta', _arc_meta_calc(), now()) on conflict (k) do update set v = excluded.v, at = excluded.at $$;
create or replace function public.arc_meta() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select v from arc_cache where k = 'meta'), _arc_meta_calc()) $$;

create or replace function public.arc_works(p_year int, p_genre text default null, p_lim int default 30, p_off int default 0) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with w as (select key, title, year, poster, lang, pop from ip_work where year = p_year and poster is not null and not _arc_skip(genres) and (coalesce(p_genre,'') = '' or genres && _arc_gen(p_genre)))
  select jsonb_build_object('n', (select count(*) from w), 'items', coalesce((select jsonb_agg(jsonb_build_object('k', key, 't', title, 'y', year, 'p', poster) order by o) from
    (select *, row_number() over (order by (lang = 'ko') desc, pop desc nulls last, key) o from w order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0)) z), '[]')) $$;

create or replace function public.arc_people(p_ini text, p_sort text default 'name', p_lim int default 30, p_off int default 0) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with p as materialized (select p.id, p.name, p.region, p.pop, p.tmdb_id from people p where p.merged_into is null and not coalesce(p.blocked, false) and _arc_ini(p.name) = p_ini
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
        and exists (select 1 from ip_cast c where c.tmdb_person = p.tmdb_id and c.profile is not null)),
  z as (select *, row_number() over (order by (region = 'kr') desc nulls last, case when p_sort = 'pop' then pop end desc nulls last, name collate "C", id) o from p order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0))
  select jsonb_build_object('n', (select count(*) from p), 'items', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'n', z.name, 'p', _arc_face(z.id), 'w', k.title) order by z.o)
    from z left join lateral (select w.title from ip_cast c join ip_work w on w.key = c.key where c.tmdb_person = z.tmdb_id and not _arc_skip(w.genres)
      order by (c.ord <= 4) desc nulls last, (w.lang = 'ko' and z.region = 'kr') desc, w.pop desc nulls last limit 1) k on true), '[]')) $$;

create or replace function public._arc_role_j(v public._arc_role_v) returns jsonb language sql stable set search_path to 'public' as $$
  select jsonb_build_object('id', v.id, 'ch', v.ch, 'o', v.orig, 'op', v.orig_pid, 'img', _arc_face(v.orig_pid), 't', v.title, 'y', v.y, 'po', v.poster, 'rt', v.rtype) $$;

create or replace function public.arc_roles(p_type text, p_lim int default 24, p_off int default 0) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with r as materialized (select * from _arc_role_v where rtype = p_type),
  z as (select r.*, row_number() over (order by (r.orig_pid is not null) desc, coalesce((select w.lang = 'ko' from ip_work w where w.key = r.wkey), false) desc, r.pos nulls last, r.id) o from r order by o limit least(greatest(p_lim,1),60) offset greatest(p_off,0))
  select jsonb_build_object('n', (select count(*) from r), 'items', coalesce((select jsonb_agg(_arc_role_j(v) order by z.o) from z join _arc_role_v v on v.id = z.id), '[]')) $$;

create or replace function public.arc_role(p_rid bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare v _arc_role_v; tg text[]; c jsonb;
begin
  -- 같은 작품의 다른 판 배역 번호로 들어와도 대표 배역으로
  select * into v from _arc_role_v where id = p_rid;
  if v.id is null then
    select x.* into v from roles r join topics t on t.id = r.topic_id join _arc_role_v x on x.wkey = topic_tmdb_key(t.work) and regexp_replace(x.ch,'\s*\(.*\)$','') = regexp_replace(r.ch,'\s*\(.*\)$','') where r.id = p_rid limit 1;
  end if;
  if v.id is null then return null; end if;
  select card into c from role_card where role_id = v.id;
  if c is null then select rc.card into c from roles r join topics t on t.id = r.topic_id join role_card rc on rc.role_id = r.id where topic_tmdb_key(t.work) = v.wkey and regexp_replace(r.ch,'\s*\(.*\)$','') = regexp_replace(v.ch,'\s*\(.*\)$','') limit 1; end if;
  select array_agg(distinct w) into tg from jsonb_array_elements_text(coalesce(c->'tags','[]')) x, regexp_split_to_table(x,'\s+') w where char_length(w) >= 2;
  return _arc_role_j(v) || jsonb_build_object('tid', v.tid, 'open', v.op, 'wkey', v.wkey, 'sum', c->>'summary', 'tags', coalesce(c->'tags','[]'),
    'like', coalesce((select jsonb_agg(_arc_role_j(x.r) order by x.s desc, x.rid) from (select r, r.id rid,
        (select count(*) from role_card rc, jsonb_array_elements_text(coalesce(rc.card->'tags','[]')) q, regexp_split_to_table(q,'\s+') w where rc.role_id = r.id and w = any(coalesce(tg,'{}'))) * 3 + (r.orig_pid is not null)::int s
        from _arc_role_v r where r.rtype = v.rtype and r.id <> v.id and r.wkey is distinct from v.wkey order by s desc, r.id limit 12) x), '[]'),
    'mates', coalesce((select jsonb_agg(_arc_role_j(r) order by r.pos nulls last, r.id) from _arc_role_v r where r.wkey = v.wkey and r.id <> v.id), '[]'),
    'other', coalesce((select jsonb_agg(jsonb_build_object('k', z.key, 't', z.title, 'y', z.year, 'p', z.poster, 'c', z.ch) order by z.lead desc, z.pop desc nulls last) from
        (select w.key, w.title, w.year, w.poster, w.pop, min(ic.character) ch, bool_or(ic.ord <= 5) lead from people p join ip_cast ic on ic.tmdb_person = p.tmdb_id join ip_work w on w.key = ic.key
          where p.id = v.orig_pid and w.key is distinct from v.wkey and w.poster is not null and not _arc_skip(w.genres) group by 1,2,3,4,5 order by 7 desc, 5 desc nulls last limit 12) z), '[]'));
end $$;

-- 오늘의 도감: 한국 날짜 기준으로 배역, 배우, 작품이 번갈아. 배우는 오늘 생일인 배우 먼저(세상을 떠난 배우 제외)
create or replace function public.arc_today() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; m int := (d - date '2026-01-01') % 3; r _arc_role_v; j jsonb; c jsonb;
begin
  if m = 1 then
    select jsonb_build_object('kind','actor','id',p.id,'n',p.name,'p',_arc_face(p.id),'bd', to_char(p.birth,'MM-DD') = to_char(d,'MM-DD'),
      'w', (select jsonb_agg(t) from (select w.title t from ip_cast c join ip_work w on w.key=c.key where c.tmdb_person=p.tmdb_id and c.ord<=5 and not _arc_skip(w.genres) order by w.pop desc nulls last limit 3) q)) into j
    from people p where p.merged_into is null and not coalesce(p.blocked,false) and p.region='kr' and p.died is null and p.pop > 2
      and not exists (select 1 from person_screen s where s.person_id=p.id and s.status='hidden')
      and (select count(*) from ip_cast c join ip_work w on w.key = c.key where c.tmdb_person=p.tmdb_id and c.profile is not null and c.ord<=5 and not _arc_skip(w.genres)) >= 2
    order by coalesce(to_char(p.birth,'MM-DD') = to_char(d,'MM-DD'), false) desc, md5(p.id::text || d::text) limit 1;
  elsif m = 2 then
    select jsonb_build_object('kind','work','k',key,'t',title,'y',year,'p',poster,'g',to_jsonb(genres[1:2])) into j from ip_work
    where lang='ko' and poster is not null and not _arc_skip(genres) and pop is not null and year < extract(year from d) order by md5(key || d::text) limit 1;
  end if;
  if j is null then
    select v.* into r from _arc_role_v v join role_card rc on rc.role_id = v.id and rc.card->>'summary' is not null
      where v.orig_pid is not null and _arc_face(v.orig_pid) is not null order by exists(select 1 from ip_work w where w.key = v.wkey and w.lang='ko') desc, md5(v.id::text || d::text) limit 1;
    select card into c from role_card where role_id = r.id;
    j := _arc_role_j(r) || jsonb_build_object('kind','role','sum',c->>'summary','tags',c->'tags');
  end if;
  return j;
end $$;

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

-- 내 도감: 로그인은 본인 표와 별점, 게스트는 기기에 있는 체험 표(배역, 후보 번호)를 넘겨 이름과 사진만 받음
create or replace function public.arc_mine(p_rids bigint[] default '{}', p_cids bigint[] default '{}') returns jsonb language sql stable security definer set search_path to 'public' as $$
  with v as (select role_id rid, candidate_id cid, created_at at from votes where auth.uid() is not null and user_id = auth.uid()
      union all select r, c, now() from unnest(p_rids[1:200], p_cids[1:200]) u(r, c) where auth.uid() is null),
  x as (select v.at, r.rtype, topic_tmdb_key(t.work) k, t.title, t.work->>'poster' po, coalesce(c.person_id, case when v.cid < 0 then -v.cid end) pid
      from v join roles r on r.id = v.rid join topics t on t.id = r.topic_id left join candidates c on c.id = v.cid and c.role_id = r.id
      where coalesce(t.opens_at, now()) <= now() and coalesce(t.auto->>'status','approved') = 'approved'),
  a as (select p.id, p.name, max(x.at) at from x join people p on p.id = x.pid where p.merged_into is null and not coalesce(p.blocked, false) and not exists (select 1 from person_screen ps where ps.person_id = p.id and ps.status = 'hidden') group by 1,2),
  s as (select media || ':' || tmdb_id k, title, score, updated_at at from work_scores where auth.uid() is not null and user_id = auth.uid()),
  w as (select k, max(title) title, max(po) po, bool_or(c) cast_, max(score) score, max(at) at from
      (select k, title, po, true c, null::int score, at from x where k is not null union all select s.k, s.title, (select poster from ip_work i where i.key = s.k), false, s.score, s.at from s) q group by k)
  select jsonb_build_object('pn', (select count(*) from a), 'wn', (select count(*) from w), 'sn', (select count(*) from s),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id',id,'n',name,'p',_arc_face(id)) order by at desc) from (select * from a order by at desc limit 200) z), '[]'),
    'works', coalesce((select jsonb_agg(jsonb_build_object('k',k,'t',title,'p',po,'c',cast_,'s',score) order by at desc) from (select * from w order by at desc limit 200) z), '[]'),
    'types', coalesce((select jsonb_object_agg(rtype, n) from (select rtype, count(*) n from x where rtype is not null group by 1) z), '{}')) $$;

do $$ declare f text; begin
  foreach f in array array['_arc_ini(text)','_arc_skip(text[])','_arc_gen(text)','_arc_face(bigint)','_arc_role_j(public._arc_role_v)','_arc_meta_calc()','arc_meta_refresh()'] loop execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop;
  foreach f in array array['arc_meta()','arc_works(int,text,int,int)','arc_people(text,text,int,int)','arc_roles(text,int,int)','arc_role(bigint)','arc_today()','arc_find(text)','arc_mine(bigint[],bigint[])'] loop
    execute format('revoke all on function public.%s from public', f); execute format('grant execute on function public.%s to anon, authenticated, service_role', f); end loop; end $$;

select arc_meta_refresh();
select cron.schedule('dc-arc-meta', '41 19 * * *', 'select public.arc_meta_refresh()');
