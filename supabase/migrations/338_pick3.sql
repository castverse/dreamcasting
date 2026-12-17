-- 12/16 David: 첫 화면 "세 개만 골라 주세요"를 최애 배우, 최애 배역, 최애 작품 하나씩 고르는 세 단계로.
-- 각 단계 맨 위 검색, 그 아래 추천 5개(근거 칩). 공개 정보만(T0): 뉴스 언급 수, 판 화제 순위, 방영과 공개 상태
-- now_titles: Edge Function nowtitles가 하루 한 번 TMDB에서 한국 방영 중, 곧 공개 드라마와 한국 상영 중, 개봉 예정 영화를 채움
create table if not exists public.now_titles(
  key text primary key,            -- tv:123, movie:456
  kind text not null,              -- tv, movie
  title text not null,
  poster text,
  status text not null,            -- airing(방영 중), playing(상영 중), soon(곧 공개)
  day date,                        -- 첫 방영일이나 개봉일
  pop numeric default 0,
  origin text,
  at timestamptz default now()
);
alter table public.now_titles enable row level security;
create index if not exists now_titles_at on public.now_titles(at desc);

create or replace function public.now_titles_put(p jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into now_titles(key,kind,title,poster,status,day,pop,origin,at)
  select x->>'key', x->>'kind', x->>'title', x->>'poster', x->>'status', nullif(x->>'day','')::date, coalesce((x->>'pop')::numeric,0), x->>'origin', now()
  from jsonb_array_elements(p) x where coalesce(x->>'title','') <> ''
  on conflict (key) do update set title=excluded.title, poster=coalesce(excluded.poster, now_titles.poster), status=excluded.status, day=excluded.day, pop=excluded.pop, origin=excluded.origin, at=now();
  get diagnostics n = row_count;
  delete from now_titles where at < now() - interval '3 days';
  return n;
end $$;
revoke all on function public.now_titles_put(jsonb) from public, anon, authenticated;

-- 판과 TMDB 작품 잇기: topics.work->>'tmdb' 주소의 tv/123, movie/456
create or replace function public.topic_tmdb_key(w jsonb) returns text language sql immutable as $$
  select case when w->>'tmdb' ~ '/(tv|movie)/[0-9]+' then regexp_replace(substring(w->>'tmdb' from '/(?:tv|movie)/[0-9]+'), '^/(tv|movie)/', '\1:') end
$$;

create or replace function public.pick3_suggest(p_kind text, p_lim int default 5)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare lim int := least(greatest(coalesce(p_lim,5),1),12); out jsonb;
begin
  if p_kind = 'actor' then
    with nm as (select unnest(names) n from news_item where not coalesce(hidden,false) and created_at > now() - interval '7 days'),
    c as (select n, count(*) c from nm group by n),
    p as (select distinct on (pe.id) pe.id pid, pe.name, pe.profile->>'photo' img, coalesce(c.c,0) c, coalesce(f.sitelinks,0) + coalesce(pe.fans,0)*2 fame
          from people pe left join c on c.n = pe.name left join fl_fame f on f.person_id = pe.id
          where pe.merged_into is null and not coalesce(pe.blocked,false) and pe.died is null
            and coalesce(pe.profile->>'photo','') <> ''
            and (c.c >= 2 or exists(select 1 from candidates k join roles r on r.id = k.role_id where k.person_id = pe.id and k.in_set and r.slot is not null and role_open(r.id)))
          order by pe.id),
    top as (select * from p order by c desc, fame desc limit lim)
    select coalesce(jsonb_agg(jsonb_build_object('pid',pid,'name',name,'img',img,'chip', case when c >= 2 then '이번 주 소식 '||c else '지금 후보' end,'cc', case when c >= 2 then 'news' else 'buzz' end) order by c desc, fame desc), '[]') into out from top;
  elsif p_kind = 'role' then
    with o as (select t.id tid, t.title, t.buzz, t.work, rank() over (order by t.buzz desc nulls last) rk
               from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and coalesce(t.work->>'poster','') <> ''),
    r as (select distinct on (o.tid) r.id rid, r.ch, r.rtype, o.tid, o.title, o.rk, o.work->>'poster' img
          from o join roles r on r.topic_id = o.tid where r.slot is not null and role_open(r.id) and coalesce(r.ch,'') <> ''
          order by o.tid, r.pos),
    top as (select * from r order by rk limit lim)
    select coalesce(jsonb_agg(jsonb_build_object('rid',rid,'ch',ch,'rt',rtype,'tid',tid,'title',title,'img',img,'chip','판 화제 '||rk||'위','cc','buzz') order by rk), '[]') into out from top;
  elsif p_kind = 'work' then
    with tk as (select t.id tid, topic_tmdb_key(t.work) k from topics t where t.closed_at is null),
    nt as (select n.*, (select tid from tk where tk.k = n.key limit 1) tid,
                  row_number() over (partition by n.status order by (n.origin = 'KR') desc, n.pop desc) rn
           from now_titles n where n.at > now() - interval '3 days' and coalesce(n.poster,'') <> ''),
    a as (select key, tid, title, poster img, case status when 'airing' then '방영 중' when 'playing' then '상영 중' else '곧 공개' end chip, 'now' cc, 1 g, rn
          from nt where (status = 'airing' and rn <= 2) or (status = 'soon' and rn <= 1) or (status = 'playing' and rn <= 1)),
    b as (select 'topic:'||t.id key, t.id tid, t.title, t.work->>'poster' img, '판 화제 '||rank() over (order by t.buzz desc nulls last)||'위' chip, 'buzz' cc, 2 g,
                 row_number() over (order by t.buzz desc nulls last) rn
          from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and coalesce(t.work->>'poster','') <> ''
            and t.id not in (select tid from a where tid is not null)),
    u as (select * from a union all select * from b where rn <= lim),
    top as (select * from u order by g, rn limit lim)
    select coalesce(jsonb_agg(jsonb_build_object('key',key,'tid',tid,'title',title,'img',img,'chip',chip,'cc',cc) order by g, rn), '[]') into out from top;
  else out := '[]';
  end if;
  return out;
end $$;
grant execute on function public.pick3_suggest(text, int) to anon, authenticated;

-- 배역 검색: 열린 판의 배역 이름이나 작품 제목
create or replace function public.pick3_role_search(q text)
returns jsonb language sql stable security definer set search_path = public as $$
  with x as (select r.id rid, r.ch, r.rtype rt, t.id tid, t.title, t.work->>'poster' img,
                    (r.ch ilike '%'||q||'%') hit_ch
             from roles r join topics t on t.id = r.topic_id
             where length(trim(coalesce(q,''))) >= 1 and t.closed_at is null and r.slot is not null and role_open(r.id)
               and (r.ch ilike '%'||q||'%' or t.title ilike '%'||q||'%') and coalesce(t.work->>'poster','') <> ''
             order by (r.ch ilike '%'||q||'%') desc, t.buzz desc nulls last, r.pos limit 12)
  select coalesce(jsonb_agg(jsonb_build_object('rid',rid,'ch',ch,'rt',rt,'tid',tid,'title',title,'img',img)), '[]') from x
$$;
grant execute on function public.pick3_role_search(text) to anon, authenticated;

-- 작품 검색: 열린 판 + 방영, 공개 목록
create or replace function public.pick3_work_search(q text)
returns jsonb language sql stable security definer set search_path = public as $$
  with tk as (select t.id tid, topic_tmdb_key(t.work) k from topics t where t.closed_at is null),
  a as (select 'topic:'||t.id key, t.id tid, t.title, t.work->>'poster' img, coalesce(t.buzz,0) s from topics t
        where length(trim(coalesce(q,''))) >= 1 and t.closed_at is null and t.title ilike '%'||q||'%' and coalesce(t.work->>'poster','') <> ''),
  b as (select n.key, (select tid from tk where tk.k = n.key limit 1) tid, n.title, n.poster img, n.pop s from now_titles n
        where length(trim(coalesce(q,''))) >= 1 and n.title ilike '%'||q||'%' and coalesce(n.poster,'') <> ''),
  u as (select * from a union all select * from b where tid is null or tid not in (select tid from a)),
  top as (select * from u order by s desc limit 12)
  select coalesce(jsonb_agg(jsonb_build_object('key',key,'tid',tid,'title',title,'img',img) order by s desc), '[]') from top
$$;
grant execute on function public.pick3_work_search(text) to anon, authenticated;

-- 하루 한 번 수집(한국 시간 새벽 5시 7분 = UTC 20:07)
-- select cron.schedule('dc-nowtitles','7 20 * * *', $$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/nowtitles', headers:=jsonb_build_object('Content-Type','application/json','x-buddy-key',(select v from ops_secret where k='buddy_wake')), body:='{}'::jsonb, timeout_milliseconds:=60000)$$);
