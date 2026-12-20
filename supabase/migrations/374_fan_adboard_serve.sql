-- 374 팬 광고판 보강 (12/19): ad_serve가 누르면 갈 곳 이름(link_name)과 배우 이름(actor)을 돌려줌, 큰손 이상(누적 소각 1,500P)은 하루 새 입찰 10건(그 외 3건)
create or replace function public.ad_serve(p_kind text, p_key text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare r ad_run; cr ad_creative; nick text; burned int; v_tg text; cat record; cp record; nm text; t topics;
begin
  if not public._ad_on() or not public._ad_slot_ok(p_kind, p_key) then return null; end if;
  if p_kind = 'actor' then select name into nm from people where id = p_key::bigint;
    if exists(select 1 from likeness_optout o where o.name = nm) then return null; end if; end if;
  select * into r from ad_run where slot_kind = p_kind and slot_key = p_key and day = public._kst_today() and not hidden;
  if r.id is not null then
    select * into cr from ad_creative where id = r.creative_id and status = 'approved';
    if cr.id is not null then
      select nickname into nick from profiles where id = r.user_id;
      burned := public._ad_burned(r.user_id);
      return jsonb_build_object('t', 'fan', 'run', r.id, 'kind', cr.kind, 'txt', cr.txt, 'occasion', cr.occasion, 'brand', cr.brand, 'bg', cr.bg,
        'img_kind', cr.img_kind, 'img', case when cr.img_kind = 'poster' then (select replace(work->>'poster', '/w342/', '/w500/') from topics where id = cr.img_ref) else cr.img_ref end,
        'link_kind', cr.link_kind, 'link_ref', cr.link_ref,
        'link_name', case cr.link_kind when 'actor' then (select name from people where id::text = cr.link_ref) when 'topic' then (select title from topics where id = cr.link_ref) else null end,
        'actor', (select name from people where id = cr.person_id), 'nick', coalesce(nick, '캐스팅 팬'), 'tier', public._ad_tier(burned));
    end if;
  end if;
  -- 빈 자리: 상상 CF 결과
  if p_kind = 'actor' then v_tg := 'p:' || p_key;
  elsif p_kind = 'topic' then select * into t from topics where id = p_key;
    if t.work ? 'tmdb_id' then v_tg := 'w:' || case when t.work->>'tmdb' like '%/tv/%' then 'tv' else 'movie' end || ':' || (t.work->>'tmdb_id'); nm := t.title; end if;
  end if;
  if v_tg is not null then
    select v.cat_id, c.label, count(*) n into cat from cf_vote v join cf_cat c on c.id = v.cat_id and not c.banned where v.tg = v_tg group by 1, 2 order by 3 desc, 1 limit 1;
    if cat.cat_id is not null then
      select txt, product into cp from cf_copy cc where cc.tg = v_tg and cc.cat_id = cat.cat_id and not hidden and reports < 3 order by up desc, id limit 1;
      return jsonb_build_object('t', 'cf', 'tg', v_tg, 'name', nm, 'cat', cat.label, 'votes', cat.n, 'copy', cp.txt);
    end if;
  end if;
  return jsonb_build_object('t', 'empty', 'floor', public._ad_floor(p_kind));
end $$;

create or replace function public.ad_bid_put(p_kind text, p_key text, p_day date, p_amount int, p_creative bigint)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); b ad_bid; pts int; diff int; n int; h int;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not public._ad_on() then raise exception '팬 광고판은 아직 준비 중이에요'; end if;
  if not public._acct_saved(u) then raise exception '기록을 저장한 계정만 입찰할 수 있어요'; end if;
  if not public._ad_slot_ok(p_kind, p_key) then raise exception '없는 자리예요'; end if;
  h := public._ad_horizon(u);
  if p_day < public._kst_today() + 1 or p_day > public._kst_today() + h then raise exception '내일부터 %일 뒤까지만 입찰할 수 있어요', h; end if;
  if public._ad_closed(p_day) then raise exception '이 날짜는 입찰이 마감됐어요'; end if;
  if p_amount < public._ad_floor(p_kind) then raise exception '이 자리는 %P부터예요', public._ad_floor(p_kind); end if;
  if p_amount > 100000 then raise exception '입찰가가 너무 커요'; end if;
  if not exists(select 1 from ad_creative c where c.id = p_creative and c.user_id = u and c.status <> 'rejected') then raise exception '광고를 먼저 만들어 주세요'; end if;
  -- 같은 자리 7일 넘게 연달아 갖지 않기
  select count(*) into n from ad_run r where r.user_id = u and r.slot_kind = p_kind and r.slot_key = p_key and r.day between p_day - 7 and p_day - 1;
  if n >= 7 then raise exception '같은 자리는 7일 넘게 연달아 가질 수 없어요. 다른 팬에게도 자리를 내 주세요'; end if;
  select * into b from ad_bid where user_id = u and slot_kind = p_kind and slot_key = p_key and day = p_day and status = 'open' for update;
  select points into pts from profiles where id = u;
  if b.id is null then
    select count(*) into n from ad_bid where user_id = u and created_at >= (public._kst_today()::timestamp at time zone 'Asia/Seoul');
    if n >= case when public._ad_burned(u) >= 1500 then 10 else 3 end then raise exception '새 입찰은 하루 %건까지예요', case when public._ad_burned(u) >= 1500 then 10 else 3 end; end if;
    if coalesce(pts,0) < p_amount then raise exception '포인트가 모자라요'; end if;
    insert into ad_bid(user_id, slot_kind, slot_key, day, amount, creative_id) values (u, p_kind, p_key, p_day, p_amount, p_creative) returning * into b;
    perform award(u, -p_amount, '팬 광고 입찰 맡김', 'ad:' || b.id || ':0');
  else
    diff := p_amount - b.amount;
    if diff > 0 and coalesce(pts,0) < diff then raise exception '포인트가 모자라요'; end if;
    update ad_bid set amount = p_amount, creative_id = p_creative, seq = seq + 1, updated_at = now() where id = b.id returning * into b;
    if diff > 0 then perform award(u, -diff, '팬 광고 입찰 올림', 'ad:' || b.id || ':' || b.seq);
    elsif diff < 0 then perform award(u, -diff, '팬 광고 입찰 내림 돌려받음', 'ad:' || b.id || ':' || b.seq); end if;
  end if;
  select points into pts from profiles where id = u;
  return jsonb_build_object('id', b.id, 'amount', b.amount, 'points', pts);
end $$;

