-- 12/2 상상 CF 1단계(서버): 작품과 배우에게 어울리는 광고 종류 투표, 가짜 상품과 한 줄 카피, 공감, 신고, 광장 배너용 목록
-- 설계: 프로젝트 문서 dreamcasting/sangsang-cf-design.md
-- 대상(tg): 작품 'w:movie:123' 또는 'w:tv:123'(work.media, tmdb_id), 배우 'p:6698'(people.id)
-- 놀이 단계라 실제 브랜드 없음. 후원 보기(sponsor)는 자리만 만들어 두고 운영자만 채움. 쓰기는 모두 RPC
-- 지우는 작업 없이 추가만 함

create table if not exists public.cf_cat(
  id text primary key,
  label text not null,
  grp text not null,
  fit_types text[] not null default '{}',   -- 배역 유형 코드(film_type.code). 배우 기본 보기 고를 때
  fit_genres text[] not null default '{}',  -- 작품 장르(work.genres). 작품 기본 보기 고를 때
  banned boolean not null default false,    -- 술, 담배, 대출, 도박, 다이어트 약 등은 보기로 나오지 않음
  ord int not null default 100
);
create table if not exists public.cf_opt(
  tg text not null,
  cat_id text not null references public.cf_cat(id),
  sponsor text,          -- 2단계 후원 보기: 브랜드 이름(계약한 경우만)
  sponsor_label text,    -- 화면에 붙일 "광고" 표시 문구
  created_at timestamptz not null default now(),
  primary key(tg, cat_id)
);
create table if not exists public.cf_vote(
  tg text not null,
  voter text not null,   -- 로그인은 user id, 비로그인은 'd:'+기기 값
  user_id uuid references public.profiles(id) on delete cascade,
  cat_id text not null references public.cf_cat(id),
  at timestamptz not null default now(),
  primary key(tg, voter)
);
create index if not exists cf_vote_tg_idx on public.cf_vote(tg, cat_id);
create table if not exists public.cf_copy(
  id bigint generated always as identity primary key,
  tg text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  cat_id text references public.cf_cat(id),
  product text check (product is null or char_length(product) <= 16),  -- 가짜 상품 이름(예: 별로 안 달거든)
  txt text not null check (char_length(txt) between 2 and 30),        -- 한 줄 카피
  up int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists cf_copy_tg_idx on public.cf_copy(tg) where not hidden;
create table if not exists public.cf_copy_up(copy_id bigint references public.cf_copy(id) on delete cascade, user_id uuid references public.profiles(id) on delete cascade, primary key(copy_id, user_id));
create table if not exists public.cf_copy_report(copy_id bigint references public.cf_copy(id) on delete cascade, user_id uuid references public.profiles(id) on delete cascade, primary key(copy_id, user_id));
alter table public.cf_cat enable row level security;
alter table public.cf_opt enable row level security;
alter table public.cf_vote enable row level security;
alter table public.cf_copy enable row level security;
alter table public.cf_copy_up enable row level security;
alter table public.cf_copy_report enable row level security;
drop trigger if exists text_guard on public.cf_copy;
create trigger text_guard before insert or update on public.cf_copy for each row execute function text_guard('product', 'txt');

-- 광고 종류 사전 40개 + 금지 7개
insert into public.cf_cat(id, label, grp, fit_types, fit_genres, banned, ord) values
 ('coffee','커피','먹거리','{WLMG,CLMG,CLMA,CDMG}','{드라마,로맨스}',false,10),
 ('cancoffee','캔커피','먹거리','{CLPG,WDPA,CDPG}','{액션,Action & Adventure}',false,11),
 ('ramen','라면','먹거리','{WLPA,WDPA,WLPG}','{코미디,드라마}',false,12),
 ('chicken','치킨','먹거리','{WLPA,WLMA}','{코미디,Kids}',false,13),
 ('ionic','이온 음료','먹거리','{WLPA,WLPG,CLPA}','{액션,모험,Action & Adventure}',false,14),
 ('energy','에너지 드링크','먹거리','{CDPA,CLPA,WDPA}','{액션,스릴러}',false,15),
 ('water','생수','먹거리','{WLMG,WDMG}','{드라마,가족}',false,16),
 ('snack','과자','먹거리','{WLMA,WLMG}','{애니메이션,가족,Kids}',false,17),
 ('icecream','아이스크림','먹거리','{WLMG,WLPA}','{로맨스,애니메이션}',false,18),
 ('delivery','배달 앱','먹거리','{WLMA,WLPA}','{코미디}',false,19),
 ('buffet','호텔 뷔페','먹거리','{WDMA,CDMA}','{범죄,스릴러}',false,20),
 ('vitamin','피로회복제','먹거리','{WDPA,WDPG,WLPG}','{드라마,War & Politics}',false,21),
 ('sunscreen','자외선 차단제','뷰티','{WLPG,WLPA}','{모험,SF,Sci-Fi & Fantasy}',false,30),
 ('cosmetic','화장품','뷰티','{WDMG,WLMG,CLMG}','{로맨스}',false,31),
 ('perfume','향수','뷰티','{CDMA,CLMA,WDMA}','{로맨스,미스터리}',false,32),
 ('shampoo','샴푸','뷰티','{WDMG,WLMG}','{로맨스,드라마}',false,33),
 ('outdoor','아웃도어','패션','{CDPG,CLPG,WLPG}','{모험,서부}',false,40),
 ('watch','명품 시계','패션','{CLMA,CDMA,CLPA}','{범죄,스릴러}',false,41),
 ('suit','정장','패션','{CLMA,CDMA}','{범죄,드라마}',false,42),
 ('sneakers','운동화','패션','{WLPA,CLPA}','{액션,코미디}',false,43),
 ('glasses','안경','패션','{CDMG,CLMG}','{미스터리}',false,44),
 ('telco','통신사','생활','{WLMA,WLMG}','{드라마,SF}',false,50),
 ('phone','스마트폰','생활','{CLMG,WLMG}','{SF,Sci-Fi & Fantasy}',false,51),
 ('car','자동차','생활','{CLPG,CLPA,CDPG}','{액션,범죄}',false,52),
 ('ev','전기차','생활','{CLMG}','{SF,Sci-Fi & Fantasy}',false,53),
 ('appliance','프리미엄 가전','생활','{CLMG,CLMA}','{드라마}',false,54),
 ('bed','침대','생활','{WDMG,WDPG}','{로맨스,가족}',false,55),
 ('insurance','보험','생활','{WLPG,WDPG,CLPG}','{드라마,가족,전쟁}',false,56),
 ('bank','은행 앱','생활','{CLMA,WLMA}','{범죄}',false,57),
 ('security','보안 서비스','생활','{CLPG,CDMG}','{스릴러,범죄,공포}',false,58),
 ('sanitizer','손 소독제','생활','{WDPA,CDMG}','{공포}',false,59),
 ('doorlock','도어록','생활','{CDMG,CLPG}','{공포,스릴러}',false,60),
 ('travel','여행 앱','생활','{WLMA,WLPA}','{모험,판타지}',false,61),
 ('airline','항공사','생활','{WLMG,CLMG}','{로맨스,모험}',false,62),
 ('apartment','아파트','생활','{CLMA,CDMA}','{드라마}',false,63),
 ('pet','반려동물 사료','생활','{CDPG,WDMG}','{가족,Kids}',false,64),
 ('study','학습지','생활','{CLMG,WLMG}','{가족,애니메이션}',false,65),
 ('mgame','모바일 게임','생활','{CDPA,CLPA}','{판타지,애니메이션,Sci-Fi & Fantasy}',false,66),
 ('fitness','헬스장','생활','{WLPA,CLPA,WLPG}','{액션}',false,67),
 ('museum','박물관 전시','생활','{CDMG,WDMG}','{역사,전쟁}',false,68),
 ('x_alcohol','술','금지','{}','{}',true,900),
 ('x_tobacco','담배','금지','{}','{}',true,901),
 ('x_loan','대출','금지','{}','{}',true,902),
 ('x_gamble','도박','금지','{}','{}',true,903),
 ('x_diet','다이어트 약','금지','{}','{}',true,904),
 ('x_adult','성인 용품','금지','{}','{}',true,905),
 ('x_politic','정당, 선거','금지','{}','{}',true,906)
on conflict (id) do update set label = excluded.label, grp = excluded.grp, fit_types = excluded.fit_types, fit_genres = excluded.fit_genres, banned = excluded.banned, ord = excluded.ord;

-- 대상 확인: 있는 작품이나 배우인지, 배우 측 요청으로 빠진 배우인지
create or replace function public.cf_tg_ok(tg text)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when tg ~ '^w:(movie|tv):[0-9]{1,9}$' then exists(select 1 from work w where w.media = split_part(tg, ':', 2) and w.tmdb_id = split_part(tg, ':', 3)::int)
    when tg ~ '^p:[0-9]{1,12}$' then exists(select 1 from people p where p.id = substr(tg, 3)::bigint and not exists(select 1 from likeness_optout o where o.name = p.name))
    else false end
$$;

-- 보기 6개: 운영자가 넣은 보기가 있으면 그것, 없으면 자동(배우는 배역 유형, 작품은 장르로 5개 + 어긋나서 웃긴 1개)
create or replace function public.cf_opts(tg text)
returns text[] language plpgsql stable security definer set search_path = public as $$
declare ids text[]; codes text[]; gs text[];
begin
  select array_agg(o.cat_id order by c.ord) into ids from cf_opt o join cf_cat c on c.id = o.cat_id and not c.banned where o.tg = cf_opts.tg;
  if coalesce(array_length(ids, 1), 0) >= 2 then return ids; end if;
  if tg like 'p:%' then
    select array_agg(code order by n desc) into codes from (select code, count(*) n from film_type where person_id = substr(tg, 3)::bigint and code ~ '^[WC][LD][MP][GA]$' group by code order by 2 desc limit 4) x;
  else
    select genres into gs from work w where w.media = split_part(tg, ':', 2) and w.tmdb_id = split_part(tg, ':', 3)::int limit 1;
  end if;
  with sc as (
    select c.id, c.ord,
      coalesce((select sum(5 - array_position(codes, t)) from unnest(c.fit_types) t where t = any(coalesce(codes, '{}'))), 0)
      + coalesce((select count(*) * 2 from unnest(c.fit_genres) g where g = any(coalesce(gs, '{}'))), 0) as s,
      md5(tg || c.id) as h
    from cf_cat c where not c.banned
  ), top as (select id from sc where s > 0 order by s desc, h limit 5),
  fill as (select id from sc where id not in (select id from top) order by h limit 6)
  select array_agg(id) into ids from (
    select id from top
    union all
    select id from (select id from fill limit greatest(1, 6 - (select count(*) from top))) f
  ) z;
  return ids;
end $$;

-- 결과판: 보기별 표와 비율, 내 표, 공감순 카피(내가 쓴 것은 항상 포함)
create or replace function public.cf_board(tg text, dev text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid(); me text; ids text[]; tot int; r jsonb;
begin
  if not cf_tg_ok(tg) then return jsonb_build_object('ok', false); end if;
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  ids := cf_opts(tg);
  select count(*) into tot from cf_vote v where v.tg = cf_board.tg;
  select jsonb_build_object('ok', true, 'tg', tg, 'total', tot,
    'mine', (select cat_id from cf_vote v where v.tg = cf_board.tg and v.voter = me),
    'opts', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'label', c.label, 'grp', c.grp, 'n', coalesce(n.n, 0),
        'pct', case when tot > 0 then round(coalesce(n.n, 0) * 100.0 / tot) else 0 end,
        'sponsor', o.sponsor_label) order by coalesce(n.n, 0) desc, array_position(ids, c.id)), '[]'::jsonb)
      from cf_cat c
      left join (select cat_id, count(*) n from cf_vote v where v.tg = cf_board.tg group by cat_id) n on n.cat_id = c.id
      left join cf_opt o on o.tg = cf_board.tg and o.cat_id = c.id
      where c.id = any(ids) or n.n > 0),
    'copies', (select coalesce(jsonb_agg(x order by x->>'mine' desc, (x->>'up')::int desc, x->>'at' desc), '[]'::jsonb) from (
        select jsonb_build_object('id', k.id, 'txt', k.txt, 'product', k.product, 'cat', k.cat_id, 'cat_label', c.label, 'up', k.up,
          'nick', p.nickname, 'mine', (k.user_id = u), 'liked', exists(select 1 from cf_copy_up q where q.copy_id = k.id and q.user_id = u), 'at', k.created_at) x
        from cf_copy k join profiles p on p.id = k.user_id left join cf_cat c on c.id = k.cat_id
        where k.tg = cf_board.tg and not k.hidden
        order by (k.user_id = u) desc nulls last, k.up desc, k.created_at desc limit 12) y)
  ) into r;
  return r;
end $$;

-- 투표: 대상당 1표, 다시 고르면 바뀜, 같은 걸 다시 누르면 취소. 비로그인은 기기 값으로
create or replace function public.cf_vote_set(tg text, cat text, dev text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); me text; cur text;
begin
  if not cf_tg_ok(tg) then raise exception '없는 작품이나 배우예요'; end if;
  me := coalesce(u::text, case when dev ~ '^[A-Za-z0-9_-]{16,64}$' then 'd:' || dev end);
  if me is null then raise exception '잠시 후 다시 눌러 주세요'; end if;
  if not (cat = any(cf_opts(tg))) then raise exception '고를 수 없는 광고예요'; end if;
  select cat_id into cur from cf_vote v where v.tg = cf_vote_set.tg and v.voter = me;
  if cur = cat then delete from cf_vote v where v.tg = cf_vote_set.tg and v.voter = me;
  else insert into cf_vote(tg, voter, user_id, cat_id) values (tg, me, u, cat) on conflict on constraint cf_vote_pkey do update set cat_id = excluded.cat_id, at = now(); end if;
  return cf_board(tg, dev);
end $$;

-- 카피 쓰기: 로그인과 닉네임 필요, 대상당 3개까지, 하루 20개까지
create or replace function public.cf_copy_post(tg text, txt text, product text default null, cat text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); t text := btrim(coalesce(txt, '')); pr text := nullif(btrim(coalesce(product, '')), '');
begin
  if u is null or not exists(select 1 from profiles where id = u and nickname is not null) then raise exception '로그인 후 닉네임을 정해 주세요'; end if;
  if not cf_tg_ok(tg) then raise exception '없는 작품이나 배우예요'; end if;
  if char_length(t) < 2 or char_length(t) > 30 then raise exception '카피는 2~30자로 써 주세요'; end if;
  if pr is not null and char_length(pr) > 16 then raise exception '상품 이름은 16자까지예요'; end if;
  if cat is not null and not exists(select 1 from cf_cat where id = cat and not banned) then raise exception '고를 수 없는 광고예요'; end if;
  if (select count(*) from cf_copy k where k.tg = cf_copy_post.tg and k.user_id = u) >= 3 then raise exception '한 작품이나 배우에 카피는 3개까지 쓸 수 있어요'; end if;
  if (select count(*) from cf_copy k where k.user_id = u and k.created_at > now() - interval '1 day') >= 20 then raise exception '오늘은 카피를 충분히 썼어요. 내일 다시 써 주세요'; end if;
  insert into cf_copy(tg, user_id, cat_id, product, txt) values (tg, u, cat, pr, t);
  return cf_board(tg, null);
end $$;

-- 공감(다시 누르면 취소), 내 카피 지우기는 숨김으로
create or replace function public.cf_copy_up(cid bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); on_ boolean;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if exists(select 1 from cf_copy_up where copy_id = cid and user_id = u) then
    delete from cf_copy_up where copy_id = cid and user_id = u; update cf_copy set up = greatest(0, up - 1) where id = cid; on_ := false;
  else
    insert into cf_copy_up values (cid, u); update cf_copy set up = up + 1 where id = cid; on_ := true;
  end if;
  return jsonb_build_object('on', on_, 'up', (select up from cf_copy where id = cid));
end $$;

create or replace function public.cf_copy_hide(cid bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  update cf_copy set hidden = true where id = cid and user_id = auth.uid();
end $$;

-- 신고: 3건이면 숨김(그 외 콘텐츠 기준)
create or replace function public.cf_copy_report(cid bigint)
returns void language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  insert into cf_copy_report values (cid, u) on conflict do nothing;
  if found then update cf_copy set reports = reports + 1, hidden = (reports + 1) >= 3 where id = cid; end if;
end $$;

-- 광장 배너용: 표가 minv개 이상 모인 대상. 1위 광고 종류와 비율, 공감 1위 카피
create or replace function public.cf_banner(lim int default 6, minv int default 10)
returns jsonb language sql stable security definer set search_path = public as $$
  with t as (
    select v.tg, count(*) n from cf_vote v group by v.tg having count(*) >= greatest(1, minv)
  ), top as (
    select distinct on (v.tg) v.tg, v.cat_id, count(*) n from cf_vote v join t on t.tg = v.tg group by v.tg, v.cat_id order by v.tg, count(*) desc, v.cat_id
  )
  select coalesce(jsonb_agg(x order by (x->>'total')::int desc), '[]'::jsonb) from (
    select jsonb_build_object('tg', t.tg, 'total', t.n,
      'kind', left(t.tg, 1),
      'label', case when t.tg like 'p:%' then (select name from people where id = substr(t.tg, 3)::bigint) else (select title from work w where w.media = split_part(t.tg, ':', 2) and w.tmdb_id = split_part(t.tg, ':', 3)::int limit 1) end,
      'tmdb', case when t.tg like 'p:%' then (select tmdb_id from people where id = substr(t.tg, 3)::bigint) else split_part(t.tg, ':', 3)::int end,
      'cat', top.cat_id, 'cat_label', c.label, 'pct', round(top.n * 100.0 / t.n),
      'copy', (select jsonb_build_object('txt', k.txt, 'product', k.product, 'nick', p.nickname) from cf_copy k join profiles p on p.id = k.user_id where k.tg = t.tg and not k.hidden order by k.up desc, k.created_at limit 1)) x
    from t join top on top.tg = t.tg join cf_cat c on c.id = top.cat_id
    where cf_tg_ok(t.tg)
    order by t.n desc limit least(greatest(lim, 1), 20)
  ) y
$$;

-- 운영자: 대상별 보기 넣고 빼기, 후원 표시(2단계)
create or replace function public.cf_opt_set(tg text, cat text, on_ boolean default true, sponsor text default null, sponsor_label text default null)
returns text[] language plpgsql security definer set search_path = public as $$
begin
  perform op_check();
  if not cf_tg_ok(tg) then raise exception '없는 대상이에요'; end if;
  if on_ then
    if not exists(select 1 from cf_cat where id = cat and not banned) then raise exception '고를 수 없는 광고예요'; end if;
    insert into cf_opt(tg, cat_id, sponsor, sponsor_label) values (tg, cat, sponsor, sponsor_label)
      on conflict on constraint cf_opt_pkey do update set sponsor = excluded.sponsor, sponsor_label = excluded.sponsor_label;
  else
    delete from cf_opt o where o.tg = cf_opt_set.tg and o.cat_id = cat;
  end if;
  return cf_opts(tg);
end $$;

-- 광고 종류 목록(카피 쓸 때 고르기용, 금지 제외)
create or replace function public.cf_cats()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'label', label, 'grp', grp) order by ord), '[]'::jsonb) from cf_cat where not banned
$$;

revoke execute on function public.cf_opt_set(text, text, boolean, text, text) from anon;
revoke execute on function public.cf_copy_post(text, text, text, text) from anon;
revoke execute on function public.cf_copy_up(bigint) from anon;
revoke execute on function public.cf_copy_hide(bigint) from anon;
revoke execute on function public.cf_copy_report(bigint) from anon;
