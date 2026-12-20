-- 373 팬 광고판 (12/19 David 승인, 프로젝트 문서 point-ad-auction-2026-12-19.md)
-- 팬이 포인트로 광고 자리(자리 x 날짜)를 봉인 입찰. 마감은 게재 전날 21:00 KST, 낙찰가는 2등 +1P, 낙찰 포인트는 소각.
-- 팬 광고는 상업 광고가 아니라 '광고인 척하는 놀이'. 상품 판매, 바깥 링크, 연락처 없음.
-- 자리: actor(배우 페이지, key=people.id), topic(판 페이지, key=topics.id), result(결과 시트, key=topics.cat)
-- 소재 검수: AI(vision {ads:true}) 뒤 관리자 승인. 마감 때 승인 안 된 소재의 입찰은 반환.
-- 빈 자리는 상상 CF 결과 카드로 채움(ad_serve). 스위치 app_config ad_board.

insert into app_config(k, v) values ('ad_board', '{"on":false}') on conflict (k) do nothing;

create table if not exists public.ad_creative(
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('celebrate','cheer','model','imagine')),
  txt text not null check (char_length(txt) between 2 and 30),
  occasion text check (occasion is null or char_length(occasion) <= 16),
  brand text check (brand is null or char_length(brand) <= 20),
  bg smallint not null default 0 check (bg between 0 and 5),
  img_kind text check (img_kind is null or img_kind in ('embed','poster','fanart','silhouette')),
  img_ref text check (img_ref is null or char_length(img_ref) <= 400),
  link_kind text not null check (link_kind in ('actor','topic','cf','news')),
  link_ref text not null check (char_length(link_ref) <= 200),
  person_id bigint references people(id) on delete set null,
  status text not null default 'ai_wait' check (status in ('ai_wait','admin_wait','approved','rejected')),
  ai jsonb, ai_at timestamptz, flag text,
  why text, reviewed_by uuid, reviewed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists ad_creative_user on ad_creative(user_id, created_at desc);
create index if not exists ad_creative_status on ad_creative(status) where status in ('ai_wait','admin_wait');

create table if not exists public.ad_bid(
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  slot_kind text not null check (slot_kind in ('actor','topic','result')),
  slot_key text not null check (char_length(slot_key) <= 60),
  day date not null,
  amount int not null check (amount between 1 and 100000),
  creative_id bigint not null references ad_creative(id) on delete cascade,
  status text not null default 'open' check (status in ('open','won','lost','withdrawn','refused')),
  price int, seq int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index if not exists ad_bid_one on ad_bid(user_id, slot_kind, slot_key, day) where status = 'open';
create index if not exists ad_bid_cell on ad_bid(slot_kind, slot_key, day) where status = 'open';
create index if not exists ad_bid_user on ad_bid(user_id, created_at desc);

create table if not exists public.ad_run(
  id bigserial primary key,
  bid_id bigint references ad_bid(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  slot_kind text not null, slot_key text not null, day date not null,
  creative_id bigint references ad_creative(id) on delete set null,
  price int not null, bids int not null default 1,
  imp int not null default 0, tap int not null default 0,
  reports int not null default 0, hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique(slot_kind, slot_key, day));
create index if not exists ad_run_user on ad_run(user_id, day desc);

create table if not exists public.ad_report(
  run_id bigint not null references ad_run(id) on delete cascade,
  who text not null, created_at timestamptz not null default now(),
  primary key(run_id, who));

alter table ad_creative enable row level security;
alter table ad_bid enable row level security;
alter table ad_run enable row level security;
alter table ad_report enable row level security;

create or replace function public._ad_on() returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select (v->>'on')::boolean from app_config where k = 'ad_board'), false) $$;

create or replace function public._kst_today() returns date language sql stable as $$ select (now() at time zone 'Asia/Seoul')::date $$;

-- 자리별 최저가
create or replace function public._ad_floor(k text) returns int language sql immutable as $$
  select case k when 'actor' then 20 when 'topic' then 30 when 'result' then 50 else 100 end $$;

-- 누적 소각 포인트와 등급
create or replace function public._ad_burned(u uuid) returns int language sql stable security definer set search_path to 'public' as $$
  select coalesce(sum(price), 0)::int from ad_run where user_id = u $$;
create or replace function public._ad_tier(b int) returns text language sql immutable as $$
  select case when b >= 5000 then '전설' when b >= 1500 then '큰손' when b >= 300 then '단골' when b > 0 then '신인' else null end $$;

-- 입찰 가능한 마지막 날(큰손 이상은 60일, 그 외 14일)
create or replace function public._ad_horizon(u uuid) returns int language sql stable security definer set search_path to 'public' as $$
  select case when public._ad_burned(u) >= 1500 then 60 else 14 end $$;

-- 마감 지났는지: 게재일 전날 21:00 KST
create or replace function public._ad_closed(d date) returns boolean language sql stable as $$
  select now() >= ((d - 1)::timestamp + interval '21 hours') at time zone 'Asia/Seoul' $$;

create or replace function public._ad_slot_ok(k text, key text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select case k
    when 'actor' then key ~ '^[0-9]{1,12}$' and exists(select 1 from people p where p.id = key::bigint and p.merged_into is null)
    when 'topic' then exists(select 1 from topics t where t.id = key)
    when 'result' then key in (select distinct cat from topics where cat is not null)
    else false end $$;

-- 소재 만들기와 고치기
create or replace function public.ad_creative_put(p_id bigint, p_kind text, p_txt text, p_occasion text, p_brand text, p_bg int,
  p_img_kind text, p_img_ref text, p_link_kind text, p_link_ref text, p_person bigint)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); t text := btrim(coalesce(p_txt,'')); rid bigint; n int;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not public._acct_saved(u) then raise exception '기록을 저장한 계정만 팬 광고를 만들 수 있어요'; end if;
  if t ~* '(https?://|www\.|\.com|\.kr|\.net|@[a-z0-9_]{3,}|[0-9]{2,4}-[0-9]{3,4}-[0-9]{4}|카톡|오픈채팅|계좌|입금|할인|최저가|구매|판매|쿠폰)' then
    raise exception '링크, 연락처, 판매 문구는 넣을 수 없어요. 팬 광고는 마음만 담아요'; end if;
  if p_kind <> 'model' and p_brand is not null and btrim(p_brand) <> '' then raise exception '브랜드 이름은 모델 발탁 축하에서만 쓸 수 있어요'; end if;
  if p_img_kind = 'embed' and (p_img_ref is null or p_img_ref !~* '^https://(www\.)?(x\.com|twitter\.com|instagram\.com|youtube\.com|youtu\.be)/') then
    raise exception '공식 SNS 게시물 주소(X, 인스타그램, 유튜브)만 붙일 수 있어요'; end if;
  if p_img_kind = 'fanart' and (p_img_ref is null or split_part(p_img_ref, '/', 1) <> u::text) then raise exception '팬아트를 다시 올려 주세요'; end if;
  if p_img_kind = 'poster' and (p_img_ref is null or not exists(select 1 from topics where id = p_img_ref)) then raise exception '포스터를 쓸 판을 골라 주세요'; end if;
  if p_link_kind = 'actor' and p_link_ref !~ '^[0-9]{1,12}$' then raise exception '연결할 배우를 골라 주세요'; end if;
  if p_link_kind = 'topic' and not exists(select 1 from topics where id = p_link_ref) then raise exception '연결할 판을 골라 주세요'; end if;
  select count(*) into n from ad_creative where user_id = u and created_at > now() - interval '1 day';
  if p_id is null and n >= 10 then raise exception '팬 광고는 하루 10개까지 만들 수 있어요'; end if;
  if p_id is not null then
    update ad_creative set kind = p_kind, txt = t, occasion = nullif(btrim(coalesce(p_occasion,'')),''), brand = nullif(btrim(coalesce(p_brand,'')),''),
      bg = coalesce(p_bg,0), img_kind = p_img_kind, img_ref = p_img_ref, link_kind = p_link_kind, link_ref = p_link_ref, person_id = p_person,
      status = 'ai_wait', ai = null, ai_at = null, flag = null, why = null, reviewed_by = null, reviewed_at = null, updated_at = now()
    where id = p_id and user_id = u returning id into rid;
    if rid is null then raise exception '고칠 수 없는 광고예요'; end if;
    return rid;
  end if;
  insert into ad_creative(user_id, kind, txt, occasion, brand, bg, img_kind, img_ref, link_kind, link_ref, person_id)
  values (u, p_kind, t, nullif(btrim(coalesce(p_occasion,'')),''), nullif(btrim(coalesce(p_brand,'')),''), coalesce(p_bg,0), p_img_kind, p_img_ref, p_link_kind, p_link_ref, p_person)
  returning id into rid;
  return rid;
end $$;

-- 자리의 날짜별 상황(맛보기 T2: 경쟁 막대 0~3, 예상 범위, 내 입찰)
create or replace function public.ad_slot_days(p_kind text, p_key text, p_n int default 14)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); d0 date := public._kst_today() + 1; h int; res jsonb;
begin
  if not public._ad_slot_ok(p_kind, p_key) then return '[]'::jsonb; end if;
  h := case when u is null then 14 else public._ad_horizon(u) end;
  select coalesce(jsonb_agg(jsonb_build_object(
    'day', d, 'closed', public._ad_closed(d),
    'heat', case when c = 0 then 0 when c = 1 then 1 when c <= 3 then 2 else 3 end,
    'lo', case when c >= 2 then greatest(public._ad_floor(p_kind), (floor(md * 0.8 / 10) * 10)::int) else null end,
    'hi', case when c >= 2 then (ceil(mx * 1.2 / 10) * 10)::int else null end,
    'taken', exists(select 1 from ad_run r where r.slot_kind = p_kind and r.slot_key = p_key and r.day = d),
    'mine', (select jsonb_build_object('id', b.id, 'amount', b.amount, 'creative', b.creative_id) from ad_bid b where b.user_id = u and b.slot_kind = p_kind and b.slot_key = p_key and b.day = d and b.status = 'open')
  ) order by d), '[]'::jsonb) into res
  from (select d::date d,
          (select count(*) from ad_bid b where b.slot_kind = p_kind and b.slot_key = p_key and b.day = d::date and b.status = 'open') c,
          (select percentile_cont(.5) within group (order by amount) from ad_bid b where b.slot_kind = p_kind and b.slot_key = p_key and b.day = d::date and b.status = 'open') md,
          (select max(amount) from ad_bid b where b.slot_kind = p_kind and b.slot_key = p_key and b.day = d::date and b.status = 'open') mx
        from generate_series(d0, d0 + least(greatest(coalesce(p_n,14),1), h) - 1, interval '1 day') d) z;
  return jsonb_build_object('floor', public._ad_floor(p_kind), 'horizon', h, 'days', res);
end $$;

-- 입찰(같은 칸에 다시 부르면 금액을 바꿈). 포인트는 맡겨 둠(차감), 바뀐 만큼만 더 내거나 돌려받음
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
    if n >= 3 then raise exception '새 입찰은 하루 3건까지예요'; end if;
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

create or replace function public.ad_bid_withdraw(p_id bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); b ad_bid; pts int;
begin
  select * into b from ad_bid where id = p_id and user_id = u and status = 'open' for update;
  if b.id is null then raise exception '거둘 입찰이 없어요'; end if;
  if public._ad_closed(b.day) then raise exception '이미 마감된 입찰이에요'; end if;
  update ad_bid set status = 'withdrawn', updated_at = now() where id = b.id;
  perform award(u, b.amount, '팬 광고 입찰 거둠 돌려받음', 'ad:' || b.id || ':back');
  select points into pts from profiles where id = u;
  return jsonb_build_object('points', pts);
end $$;

-- 마감: 게재일 하루 전 21:00 KST(cron 12:00 UTC). 칸마다 승인된 소재의 1등이 2등+1P로 낙찰, 낙찰 포인트는 소각
create or replace function public.ad_close(p_day date default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare d date := coalesce(p_day, public._kst_today() + 1); cell record; w ad_bid; v_2nd int; v_price int; won int := 0; lost int := 0; c int;
begin
  for cell in select distinct slot_kind, slot_key from ad_bid where day = d and status = 'open' loop
    w := null; v_2nd := null;
    -- 승인된 소재의 입찰만 경쟁
    select b.* into w from ad_bid b join ad_creative cr on cr.id = b.creative_id
      where b.slot_kind = cell.slot_kind and b.slot_key = cell.slot_key and b.day = d and b.status = 'open' and cr.status = 'approved'
      order by b.amount desc, b.created_at asc limit 1;
    select count(*) into c from ad_bid b where b.slot_kind = cell.slot_kind and b.slot_key = cell.slot_key and b.day = d and b.status = 'open';
    if w.id is not null and not exists(select 1 from ad_run r where r.slot_kind = cell.slot_kind and r.slot_key = cell.slot_key and r.day = d) then
      select max(b.amount) into v_2nd from ad_bid b join ad_creative cr on cr.id = b.creative_id
        where b.slot_kind = cell.slot_kind and b.slot_key = cell.slot_key and b.day = d and b.status = 'open' and cr.status = 'approved' and b.id <> w.id;
      v_price := least(w.amount, greatest(public._ad_floor(cell.slot_kind), coalesce(v_2nd + 1, public._ad_floor(cell.slot_kind))));
      update ad_bid set status = 'won', price = v_price, updated_at = now() where id = w.id;
      insert into ad_run(bid_id, user_id, slot_kind, slot_key, day, creative_id, price, bids) values (w.id, w.user_id, cell.slot_kind, cell.slot_key, d, w.creative_id, v_price, c);
      if w.amount > v_price then perform award(w.user_id, w.amount - v_price, '팬 광고 낙찰 차액 돌려받음', 'ad:' || w.id || ':rest'); end if;
      insert into notices(user_id, kind, body, link) values (w.user_id, 'adboard',
        format('낙찰! %s 팬 광고가 걸려요. %sP만 냈어요', to_char(d, 'MM/DD'), v_price), '#adboard');
      won := won + 1;
    end if;
    -- 나머지는 모두 반환
    for w in select * from ad_bid b where b.slot_kind = cell.slot_kind and b.slot_key = cell.slot_key and b.day = d and b.status = 'open' loop
      update ad_bid set status = case when exists(select 1 from ad_creative cr where cr.id = w.creative_id and cr.status = 'approved') then 'lost' else 'refused' end, updated_at = now() where id = w.id;
      perform award(w.user_id, w.amount, '팬 광고 입찰 돌려받음', 'ad:' || w.id || ':back');
      insert into notices(user_id, kind, body, link) values (w.user_id, 'adboard',
        case when exists(select 1 from ad_creative cr where cr.id = w.creative_id and cr.status = 'approved')
          then format('%s 팬 광고 자리는 다른 팬에게 갔어요. %sP를 돌려받았어요', to_char(d, 'MM/DD'), w.amount)
          else format('%s 팬 광고는 검수가 끝나지 않아 걸리지 못했어요. %sP를 돌려받았어요', to_char(d, 'MM/DD'), w.amount) end, '#adboard');
      lost := lost + 1;
    end loop;
  end loop;
  return jsonb_build_object('day', d, 'won', won, 'refunded', lost);
end $$;

-- 화면 쪽 한 칸: 오늘 낙찰 팬 광고, 없으면 상상 CF 결과, 없으면 오디션 중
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
        'link_kind', cr.link_kind, 'link_ref', cr.link_ref, 'nick', coalesce(nick, '캐스팅 팬'), 'tier', public._ad_tier(burned));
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

create or replace function public.ad_hit(p_run bigint, p_tap boolean default false) returns void language sql security definer set search_path to 'public' as $$
  update ad_run set imp = imp + case when p_tap then 0 else 1 end, tap = tap + case when p_tap then 1 else 0 end
  where id = p_run and day = public._kst_today() $$;

create or replace function public.ad_report_put(p_run bigint, p_sid text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare who text := coalesce(auth.uid()::text, 'sid:' || left(coalesce(p_sid,''), 60)); n int;
begin
  if who = 'sid:' then raise exception '잠시 후 다시 시도해 주세요'; end if;
  insert into ad_report(run_id, who) values (p_run, who) on conflict do nothing;
  select count(*) into n from ad_report where run_id = p_run;
  update ad_run set reports = n, hidden = hidden or n >= 3 where id = p_run;
  return jsonb_build_object('reports', n);
end $$;

-- 내 광고판
create or replace function public.my_ads() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); b int;
begin
  if u is null then return null; end if;
  b := public._ad_burned(u);
  return jsonb_build_object(
    'on', public._ad_on(), 'saved', public._acct_saved(u), 'points', (select points from profiles where id = u),
    'burned', b, 'tier', public._ad_tier(b), 'horizon', public._ad_horizon(u),
    'next', case when b < 300 then 300 when b < 1500 then 1500 when b < 5000 then 5000 else null end,
    'creatives', (select coalesce(jsonb_agg(to_jsonb(c) - 'user_id' - 'reviewed_by' - 'ai' order by c.created_at desc), '[]'::jsonb) from (select * from ad_creative where user_id = u order by created_at desc limit 30) c),
    'bids', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.slot_kind, 'key', x.slot_key, 'day', x.day, 'amount', x.amount, 'price', x.price, 'status', x.status, 'creative', x.creative_id,
        'label', case x.slot_kind when 'actor' then (select name from people where id::text = x.slot_key) when 'topic' then (select title from topics where id = x.slot_key) else x.slot_key end,
        'lead', case when x.status = 'open' then not exists(select 1 from ad_bid o where o.slot_kind = x.slot_kind and o.slot_key = x.slot_key and o.day = x.day and o.status = 'open' and o.id <> x.id and (o.amount > x.amount or (o.amount = x.amount and o.created_at < x.created_at))) else null end
      ) order by x.day desc, x.id desc), '[]'::jsonb) from (select * from ad_bid where user_id = u order by created_at desc limit 40) x),
    'runs', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.slot_kind, 'key', r.slot_key, 'day', r.day, 'price', r.price, 'imp', r.imp, 'tap', r.tap, 'hidden', r.hidden, 'creative', r.creative_id) order by r.day desc), '[]'::jsonb) from (select * from ad_run where user_id = u order by day desc limit 30) r));
end $$;

-- 명예의 광고판: 이 자리에 걸렸던 지난 팬 광고
create or replace function public.ad_hall(p_kind text, p_key text, p_lim int default 20) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', r.day, 'kind', c.kind, 'txt', c.txt, 'occasion', c.occasion, 'bg', c.bg, 'nick', p.nickname, 'tier', public._ad_tier(public._ad_burned(r.user_id))) order by r.day desc), '[]'::jsonb)
  from (select * from ad_run where slot_kind = p_kind and slot_key = p_key and not hidden and day <= public._kst_today() order by day desc limit least(greatest(p_lim,1),50)) r
  join ad_creative c on c.id = r.creative_id and c.status = 'approved' left join profiles p on p.id = r.user_id $$;

-- 검수: vision 함수용
create or replace function public.ad_review_todo(lim int default 10) returns jsonb language sql security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('id', c.id, 'kind', c.kind, 'txt', c.txt, 'occasion', c.occasion, 'brand', c.brand, 'img_kind', c.img_kind, 'img_ref', c.img_ref,
      'name', (select name from people where id = c.person_id)) x
    from ad_creative c where c.status = 'ai_wait' order by c.created_at limit least(greatest(lim,1),30)) z $$;

create or replace function public.ad_review_set(cid bigint, verdict text, res jsonb) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if verdict not in ('ok','block','review') then raise exception 'bad verdict'; end if;
  update ad_creative set ai = res || jsonb_build_object('verdict', verdict), ai_at = now(),
    flag = case when verdict = 'review' then coalesce(res->>'why', 'AI가 확인을 요청') else null end,
    status = case when status <> 'ai_wait' then status when verdict = 'block' then 'rejected' else 'admin_wait' end,
    why = case when verdict = 'block' then coalesce(res->>'why', '운영 기준에 맞지 않아요') else why end
  where id = cid;
  if verdict = 'block' then
    insert into notices(user_id, kind, body, link) select user_id, 'adboard', '만든 팬 광고가 운영 기준에 맞지 않아 걸 수 없어요. 내 광고판에서 고쳐 다시 올려 주세요', '#adboard' from ad_creative where id = cid;
  end if;
end $$;

-- 관리자
create or replace function public.admin_ad_list(p_status text default 'wait') returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'txt', c.txt, 'occasion', c.occasion, 'brand', c.brand, 'bg', c.bg, 'img_kind', c.img_kind, 'img_ref', c.img_ref,
      'link_kind', c.link_kind, 'link_ref', c.link_ref, 'status', c.status, 'flag', c.flag, 'ai', c.ai, 'nick', p.nickname, 'created_at', c.created_at,
      'bids', (select count(*) from ad_bid b where b.creative_id = c.id and b.status = 'open'),
      'next_day', (select min(day) from ad_bid b where b.creative_id = c.id and b.status = 'open')) order by c.created_at), '[]'::jsonb)
    from ad_creative c left join profiles p on p.id = c.user_id
    where case when p_status = 'wait' then c.status in ('ai_wait','admin_wait') else c.status = p_status end
    limit 200);
end $$;

create or replace function public.admin_ad_decide(cid bigint, ok boolean, p_why text default null) returns void language plpgsql security definer set search_path to 'public' as $$
declare a uuid;
begin
  a := admin_check();
  update ad_creative set status = case when ok then 'approved' else 'rejected' end, why = case when ok then null else coalesce(p_why, '운영 기준에 맞지 않아요') end,
    reviewed_by = a, reviewed_at = now() where id = cid;
  insert into notices(user_id, kind, body, link) select user_id, 'adboard',
    case when ok then '팬 광고가 검수를 통과했어요. 마감 때 1등이면 걸려요' else '팬 광고가 검수를 통과하지 못했어요: ' || coalesce(p_why, '운영 기준') end, '#adboard'
  from ad_creative where id = cid;
end $$;

create or replace function public.admin_ad_hide(p_run bigint, p_hide boolean) returns void language plpgsql security definer set search_path to 'public' as $$
begin perform admin_check(); update ad_run set hidden = p_hide where id = p_run; end $$;

-- 권한
revoke all on function public.ad_close(date), public.ad_review_todo(int), public.ad_review_set(bigint, text, jsonb), public._ad_burned(uuid), public._ad_horizon(uuid) from public, anon, authenticated;
grant execute on function public.ad_slot_days(text, text, int), public.ad_serve(text, text), public.ad_hit(bigint, boolean), public.ad_report_put(bigint, text), public.ad_hall(text, text, int) to anon, authenticated;
grant execute on function public.ad_creative_put(bigint, text, text, text, text, int, text, text, text, text, bigint), public.ad_bid_put(text, text, date, int, bigint), public.ad_bid_withdraw(bigint), public.my_ads() to authenticated;
grant execute on function public.admin_ad_list(text), public.admin_ad_decide(bigint, boolean, text), public.admin_ad_hide(bigint, boolean) to authenticated;
