-- 12/16 David: (1) 방영 중 칸에서 단막극, 묶음 프로그램, 오래 이어 온 프로그램(첫 방영 2년 넘음) 빼기
-- (2) 넷플릭스 톱10 작품에 판이 없으면 판 초안을 자동으로 만들어 승인 대기로(autogen titles, src netflix). 최근 원작 제외 규칙(12/9, 24개월)을 따르므로 2년 안 작품은 만들지 않음
-- (3) 판과 TMDB 작품 잇기에 work.tmdb_id도 씀(주소 없이 번호만 있는 판), 추천과 검색은 공개된 판에만 잇기
create or replace function public.topic_tmdb_key(w jsonb) returns text language sql immutable as $$
  select case when w->>'tmdb' ~ '/(tv|movie)/[0-9]+' then regexp_replace(substring(w->>'tmdb' from '/(?:tv|movie)/[0-9]+'), '^/(tv|movie)/', '\1:')
              when coalesce(w->>'tmdb_id','') ~ '^[0-9]+$' and w->>'kind' in ('드라마','영화') then case w->>'kind' when '드라마' then 'tv:' else 'movie:' end || (w->>'tmdb_id') end
$$;
create or replace function public.now_title_skip(t text, st text, d date) returns boolean language sql immutable as $$
  select coalesce(t,'') ~ '(스페셜|단막|드라마 ?스테이지|드라마 ?페스타|베스트 ?극장|드라마 ?시티)' or (st = 'airing' and d is not null and d < current_date - 730)
$$;

-- 넷플릭스 톱10 중 판이 아예 없는(초안, 반려 포함) 작품 제목. ip_work에 있고 2년 넘은 작품만
create or replace function public.ott_draft_todo() returns text[] language sql stable security definer set search_path = public as $$
  with wk as (select max(week) w from ott_top10 where platform = 'netflix' and country = 'KR')
  select coalesce(array_agg(distinct w.title), '{}') from ott_top10 o join wk on o.week = wk.w join ip_work w on w.key = o.tkey
  where o.platform = 'netflix' and o.country = 'KR' and o.tkey is not null and coalesce(w.year, 9999) <= extract(year from current_date)::int - 2
    and not exists (select 1 from topics t where (t.work->>'tmdb_id') = split_part(o.tkey, ':', 2) or topic_tmdb_key(t.work) = o.tkey or t.auto->>'key' = o.tkey)
$$;
revoke all on function public.ott_draft_todo() from public, anon, authenticated;
create or replace function public.ott_draft_kick() returns jsonb language plpgsql security definer set search_path = public as $$
declare tl text[] := ott_draft_todo(); auth text;
begin
  if coalesce(array_length(tl,1),0) = 0 then return jsonb_build_object('titles', 0); end if;
  select substring(command from 'Bearer ([A-Za-z0-9._-]+)') into auth from cron.job where jobname = 'dc-autogen-weekly';
  perform net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/autogen',
    headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||auth),
    body:=jsonb_build_object('titles', to_jsonb(tl), 'src', 'netflix', 'n', 5), timeout_milliseconds:=140000);
  return jsonb_build_object('titles', array_length(tl,1), 'list', to_jsonb(tl));
end $$;
revoke all on function public.ott_draft_kick() from public, anon, authenticated;
-- cron dc-ott10-draft: 매주 수 03:17 UTC(넷플릭스 수집 1시간 뒤) select ott_draft_kick()

-- 작품 추천 5개: 넷플릭스 TV 최고 순위, 넷플릭스 영화 최고 순위, 방영 중, 곧 공개, 판 화제 1위. 모자라면 같은 묶음의 다음 것으로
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
    with tk as (select t.id tid, topic_tmdb_key(t.work) k from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now())),
    wk as (select max(week) w from ott_top10 where platform = 'netflix' and country = 'KR'),
    nf as (select distinct on (o.tkey) o.tkey key, coalesce(o.title_ko, o.title) title, o.poster img, o.kind, o.rank
           from ott_top10 o, wk where o.platform = 'netflix' and o.country = 'KR' and o.week = wk.w and o.tkey is not null and coalesce(o.poster,'') <> ''
           order by o.tkey, o.rank),
    nfr as (select nf.*, row_number() over (partition by kind order by rank) rn from nf),
    a as (select key, title, img, '넷플릭스 '||rank||'위' chip, case when kind = 'tv' and rn = 1 then 1 when kind = 'film' and rn = 1 then 2 else 6 end g, rank rn from nfr),
    nt as (select n.*, row_number() over (partition by n.status order by (n.origin = 'KR') desc, n.pop desc) rn
           from now_titles n where n.at > now() - interval '3 days' and coalesce(n.poster,'') <> '' and n.key not in (select key from nf)
             and not now_title_skip(n.title, n.status, n.day)),
    b as (select key, title, poster img, case status when 'airing' then '방영 중' when 'playing' then '상영 중' else '곧 공개' end chip,
                 case when status = 'airing' and rn = 1 then 3 when status = 'soon' and rn = 1 then 4 else 7 end g, rn from nt),
    c as (select 'topic:'||t.id key, t.title, t.work->>'poster' img, '판 화제 '||rank() over (order by t.buzz desc nulls last)||'위' chip,
                 row_number() over (order by t.buzz desc nulls last) rn
          from topics t where t.closed_at is null and (t.opens_at is null or t.opens_at <= now()) and coalesce(t.work->>'poster','') <> ''),
    cc as (select key, title, img, chip, case when rn = 1 then 5 else 8 end g, rn from c where rn <= lim),
    u as (select key, title, img, chip, 'now' cc, g, rn from a union all select key, title, img, chip, 'now', g, rn from b union all select key, title, img, chip, 'buzz', g, rn from cc),
    ut as (select u.*, coalesce((select tid from tk where tk.k = u.key limit 1), case when u.key like 'topic:%' then substr(u.key, 7) end) tid from u),
    d as (select distinct on (coalesce(tid, key)) * from ut order by coalesce(tid, key), g, rn),
    top as (select * from d order by g, rn limit lim)
    select coalesce(jsonb_agg(jsonb_build_object('key',key,'tid',tid,'title',title,'img',img,'chip',chip,'cc',cc) order by g, rn), '[]') into out from top;
  else out := '[]';
  end if;
  return out;
end $$;
grant execute on function public.pick3_suggest(text, int) to anon, authenticated;

-- 작품 검색: 열린 판 + 방영, 공개 목록 + 넷플릭스 톱10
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
grant execute on function public.pick3_work_search(text) to anon, authenticated;
