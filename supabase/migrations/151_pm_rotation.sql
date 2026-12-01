-- 151 촉 질문 유형 늘리기와 로테이션(12/1 David)
-- 새 유형: nf_gl(넷플릭스 글로벌 순위 대결), nfin(다음 주에도 넷플릭스 한국 Top 10에 남을까), yt(작품 유튜브 30일 조회수 대결)
-- 피드: 유형 순서를 날마다 바꾸고, 광장 투표(role)와 위키 조회수(pv)는 한 번에 5개까지만

do $$
declare d text := pg_get_functiondef('public.pm_generate'::regproc);
  anchor text := '  select count(*) into nvs from pm_market where kind = ''vs'' and status = ''open'';';
  add text := $add$
  -- 넷플릭스 글로벌 시리즈 순위 대결(영어, 비영어)
  select max(week) into wk from nf_top10 where scope = 'global';
  if wk is not null then
    for r in with t as (select t.category, t.rank, t.title, coalesce(w.title, t.title) kt, w.poster, row_number() over (partition by t.category order by t.rank) rn
               from nf_top10 t left join nf_title nt on nt.title = t.title left join ip_work w on w.key = nt.key
               where t.scope = 'global' and t.week = wk and t.category in ('TV (English)', 'TV (Non-English)') and t.rank <= 6)
             select a.category, a.kt ka, b.kt kb, a.title ta, b.title tb, a.poster pa, b.poster pb, a.rank ra, b.rank rb from t a join t b on a.category = b.category and b.rn = a.rn + 1 and a.rn % 2 = 1 loop
      insert into pm_market(kind, q, la, lb, ia, ib, ref, closes_at, resolve_at)
      values ('nf_gl', format('다음 주 넷플릭스 세계 %s 순위, 누가 더 높을까?', case when r.category = 'TV (English)' then '영어 시리즈' else '비영어 시리즈' end),
        r.ka, r.kb, case when r.pa is not null then 'https://image.tmdb.org/t/p/w500' || r.pa end, case when r.pb is not null then 'https://image.tmdb.org/t/p/w500' || r.pb end,
        jsonb_build_object('key', 'nfgl:' || wk || ':' || r.ta || ':' || r.tb, 'week', wk + 7, 'ta', r.ta, 'tb', r.tb, 'cat', r.category, 'scope', 'global', 'now', jsonb_build_array(r.ra, r.rb)),
        (wk + 5)::timestamp at time zone 'Asia/Seoul', (wk + 10)::timestamp at time zone 'Asia/Seoul')
      on conflict do nothing;
      if found then n := n + 1; end if;
    end loop;
  end if;
  -- 다음 주에도 넷플릭스 한국 Top 10에 남을까(예, 아니오)
  select max(week) into wk from nf_top10 where scope = 'KR';
  if wk is not null and (wk + 5)::timestamp at time zone 'Asia/Seoul' > now() then
    for r in select t.category, t.rank, t.title, coalesce(w.title, t.title) kt, w.poster from nf_top10 t left join nf_title nt on nt.title = t.title left join ip_work w on w.key = nt.key
             where t.scope = 'KR' and t.week = wk and t.rank between 5 and 9 order by t.rank, t.category limit 4 loop
      insert into pm_market(kind, q, la, lb, ia, ref, closes_at, resolve_at)
      values ('nfin', format('《%s》, 다음 주에도 넷플릭스 한국 Top 10에 남을까?', r.kt), '남는다', '빠진다',
        case when r.poster is not null then 'https://image.tmdb.org/t/p/w500' || r.poster end,
        jsonb_build_object('key', 'nfin:' || wk || ':' || r.title, 'week', wk + 7, 't', r.title, 'cat', r.category, 'now', r.rank),
        (wk + 5)::timestamp at time zone 'Asia/Seoul', (wk + 10)::timestamp at time zone 'Asia/Seoul')
      on conflict do nothing;
      if found then n := n + 1; end if;
    end loop;
  end if;
  -- 작품 유튜브 화제성: 일주일 뒤 30일 조회수 대결
  if (select count(*) from pm_market where kind = 'yt' and status = 'open') < 4 then
    for r in with y as (select s.key, s.views30, w.title, w.poster, row_number() over (order by s.views30 desc) rn from yt_signal s join ip_work w on w.key = s.key
                        where s.at > now() - interval '2 days' and s.views30 >= 100000)
             select a.key ka, b.key kb, a.title ta, b.title tb, a.poster pa, b.poster pb, a.views30 va, b.views30 vb from y a join y b on b.rn = a.rn + 1 and a.rn % 2 = 1
             where b.views30 >= a.views30 * 0.7 order by random() limit 3 loop
      insert into pm_market(kind, q, la, lb, ia, ib, ref, closes_at, resolve_at)
      values ('yt', '일주일 뒤 유튜브 30일 조회수, 어느 작품이 더 많을까?', r.ta, r.tb,
        case when r.pa is not null then 'https://image.tmdb.org/t/p/w500' || r.pa end, case when r.pb is not null then 'https://image.tmdb.org/t/p/w500' || r.pb end,
        jsonb_build_object('key', 'yt:' || d || ':' || r.ka || ':' || r.kb, 'ka', r.ka, 'kb', r.kb, 'now', jsonb_build_array(r.va, r.vb)),
        (d + 1)::timestamp at time zone 'Asia/Seoul', (d + 8)::timestamp at time zone 'Asia/Seoul')
      on conflict do nothing;
      if found then n := n + 1; end if;
    end loop;
  end if;
$add$;
begin
  if position(anchor in d) = 0 then raise exception 'pm_generate anchor missing'; end if;
  execute replace(d, anchor, add || anchor);
end $$;

do $$
declare d text := pg_get_functiondef('public.pm_settle'::regproc);
  a1 text := '      if m.kind = ''nf_kr'' then
        if not exists(select 1 from nf_top10 where scope = ''KR'' and week = (m.ref->>''week'')::date) then ok := false;
        else
          select coalesce(min(rank) filter (where title = m.ref->>''ta''), 11), coalesce(min(rank) filter (where title = m.ref->>''tb''), 11) into xa, xb
            from nf_top10 where scope = ''KR'' and week = (m.ref->>''week'')::date and category = m.ref->>''cat'';';
  b1 text := '      if m.kind in (''nf_kr'', ''nf_gl'') then
        if not exists(select 1 from nf_top10 where scope = coalesce(m.ref->>''scope'', ''KR'') and week = (m.ref->>''week'')::date) then ok := false;
        else
          select coalesce(min(rank) filter (where title = m.ref->>''ta''), 11), coalesce(min(rank) filter (where title = m.ref->>''tb''), 11) into xa, xb
            from nf_top10 where scope = coalesce(m.ref->>''scope'', ''KR'') and week = (m.ref->>''week'')::date and category = m.ref->>''cat'';';
  a2 text := '      elsif m.kind = ''box'' then';
  b2 text := '      elsif m.kind = ''nfin'' then
        if not exists(select 1 from nf_top10 where scope = ''KR'' and week = (m.ref->>''week'')::date) then ok := false;
        else xa := case when exists(select 1 from nf_top10 where scope = ''KR'' and week = (m.ref->>''week'')::date and category = m.ref->>''cat'' and title = m.ref->>''t'') then 1 else 0 end; xb := 1 - xa; end if;
      elsif m.kind = ''yt'' then
        select max(views30) filter (where key = m.ref->>''ka''), max(views30) filter (where key = m.ref->>''kb'') into xa, xb
          from yt_signal where key in (m.ref->>''ka'', m.ref->>''kb'') and at >= m.resolve_at - interval ''1 day'';
        if xa is null or xb is null then ok := false; end if;
      elsif m.kind = ''box'' then';
begin
  if position(a1 in d) = 0 or position(a2 in d) = 0 then raise exception 'pm_settle anchor missing'; end if;
  d := replace(d, a1, b1); d := replace(d, a2, b2);
  execute d;
end $$;

do $$
declare d text := pg_get_functiondef('public.pm_feed'::regproc);
  a1 text := 'case pm.kind when ''ev'' then 1 when ''vs'' then 2 when ''role'' then 3 when ''nf_kr'' then 4 when ''box'' then 5 when ''pvb'' then 6 else 7 end pri';
  b1 text := 'case when pm.kind = ''ev'' then 0 else 1 + abs(hashtext(pm.kind || to_char(now() at time zone ''Asia/Seoul'', ''YYYYMMDD''))) % 97 end pri';
  a2 text := '            and (u is null or not exists(select 1 from pm_bet where market_id = pm.id and user_id = u))) m';
  b2 text := '            and (u is null or not exists(select 1 from pm_bet where market_id = pm.id and user_id = u))) m0
          where m0.ord <= case m0.kind when ''role'' then 5 when ''pv'' then 5 when ''pvb'' then 3 else 8 end) m';
  a3 text := '    from (select pm.*, row_number()';
  b3 text := '    from (select * from (select pm.*, row_number()';
begin
  if position(a1 in d) = 0 or position(a2 in d) = 0 or position(a3 in d) = 0 then raise exception 'pm_feed anchor missing'; end if;
  d := replace(d, a1, b1); d := replace(d, a2, b2); d := replace(d, a3, b3);
  execute d;
end $$;

-- VS 예측: 마감이 지난(정산 대기) 것은 빼고 세어서 늘 8개 정도 열려 있게
do $$
declare d text := pg_get_functiondef('public.pm_generate'::regproc);
  a text := 'select count(*) into nvs from pm_market where kind = ''vs'' and status = ''open'';';
  b text := 'select count(*) into nvs from pm_market where kind = ''vs'' and status = ''open'' and closes_at > now();';
begin
  if position(a in d) = 0 then raise exception 'pm_generate vs anchor missing'; end if;
  execute replace(d, a, b);
end $$;
