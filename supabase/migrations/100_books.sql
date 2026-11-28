-- 100 화제 소설 감지 (docs: dreamcasting/content-roles-v2.md 4장)
-- book_signal: 도서관 정보나루 인기대출, 급상승 소설 + 영상화 관련 뉴스 신호. Edge Function books가 채움
-- book_score(): 점수 계산, 기준을 넘은 책은 후보(cand)로 올리고 판권 사건 예측 초안(draft)을 하나 만듦
-- 운영 화면(admin.html): book_admin_list, book_make(배역을 넣어 판 초안 생성, 기존 판 승인 대기열로), book_skip
create table if not exists book_signal (
  isbn13 text primary key,
  title text not null, core text not null, authors text, publisher text, pub_year text, kdc text, cover text,
  loan_rank int, loans int, hot int,
  news_n int, adapt_n int, news jsonb, news_at timestamptz,
  score numeric not null default 0,
  status text not null default 'new' check (status in ('new','cand','topic','skip')),
  ev_id bigint, topic_id text,
  first_seen timestamptz not null default now(), last_seen timestamptz not null default now()
);
alter table book_signal enable row level security;

create or replace function public.book_score() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r record; n int := 0; mid bigint; y int := extract(year from (now() at time zone 'Asia/Seoul'))::int;
begin
  -- 대출 순위(최대 40), 급상승(20), 관련 기사(최대 20), 영상화 신호 기사(최대 30)
  update book_signal set score = round(
      coalesce(greatest(0, 40 - (loan_rank - 1) * 0.2), 0)
    + case when hot is not null then 20 else 0 end
    + least(20, coalesce(news_n, 0) * 2)
    + least(30, coalesce(adapt_n, 0) * 10), 1)
  where last_seen > now() - interval '3 days';
  update book_signal set score = 0 where last_seen <= now() - interval '3 days' and status in ('new','cand');
  update book_signal set status = 'cand' where status = 'new' and score >= 50;
  -- 후보마다 판권 사건 예측 초안 하나(운영자가 공개해야 보임). 12월에는 다음 해 기준
  for r in select * from book_signal where status in ('cand','topic') and ev_id is null loop
    if extract(month from now() at time zone 'Asia/Seoul') = 12 then y := y + 1; end if;
    insert into pm_market(kind, q, la, lb, ref, status, closes_at, resolve_at)
    values ('ev', format('『%s』, %s년 안에 영상화 판권 계약 보도가 나올까?', r.core, y), '예', '아니오',
      jsonb_build_object('key', 'ev:book:' || r.isbn13 || ':' || y, 'kw', jsonb_build_array(split_part(r.core, ' ', 1)),
        'any', jsonb_build_array('판권','영상화','드라마화','영화화','제작 확정','시리즈화'),
        'nq', format('"%s" (판권 OR 영상화 OR 드라마화 OR 영화화)', r.core), 'isbn', r.isbn13, 'src', 'book'),
      'draft', make_timestamptz(y, 12, 24, 23, 59, 0, 'Asia/Seoul'), make_timestamptz(y, 12, 31, 23, 59, 0, 'Asia/Seoul'))
    on conflict do nothing returning id into mid;
    if mid is not null then update book_signal set ev_id = mid where isbn13 = r.isbn13; n := n + 1; end if;
    mid := null;
    y := extract(year from (now() at time zone 'Asia/Seoul'))::int;
  end loop;
  return jsonb_build_object('cand', (select count(*) from book_signal where status = 'cand'), 'ev', n);
end $$;
revoke execute on function public.book_score() from public, anon, authenticated;

create or replace function public.book_admin_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform op_check();
  return coalesce((select jsonb_agg(to_jsonb(b) || jsonb_build_object('ev_status', m.status) order by b.status = 'cand' desc, b.score desc) from (
      select * from book_signal where status in ('cand','new','topic') and last_seen > now() - interval '14 days' order by status = 'cand' desc, score desc limit 40) b
    left join pm_market m on m.id = b.ev_id), '[]'::jsonb);
end $$;

-- roles: [{"ch":"배역 이름","gender":1|2,"lead":true|false}] (gender 1 여성, 2 남성). 배역은 확인된 등장인물만 넣을 것
create or replace function public.book_make(isbn text, dst text, roles jsonb) returns text language plpgsql security definer set search_path to 'public' as $$
declare b book_signal; tid text; x jsonb; i int := 0;
begin
  perform op_check();
  select * into b from book_signal where isbn13 = isbn;
  if b.isbn13 is null then raise exception '책을 찾지 못했어요'; end if;
  if dst not in ('드라마','영화') then raise exception '드라마 또는 영화로 골라 주세요'; end if;
  if jsonb_array_length(coalesce(roles,'[]')) < 2 then raise exception '배역을 2개 이상 넣어 주세요'; end if;
  tid := 'bk' || isbn;
  if exists(select 1 from topics where id = tid) then raise exception '이미 만든 판이에요'; end if;
  insert into topics(id, cat, title, info, fact, user_made, tags, src_medium, dst_medium, work, work_at, opens_at, season, auto)
  values (tid, 'wn', b.core, concat_ws(' ', nullif(b.pub_year,'') || '년', '소설', b.authors), '', false, '{소설}', '소설', dst,
    jsonb_build_object('kind', '소설', 'title', b.core, 'author', b.authors, 'publisher', b.publisher, 'year', b.pub_year, 'isbn13', b.isbn13),
    '2099-01-01T00:00:00Z', '2099-01-01T00:00:00Z', 1,
    jsonb_build_object('status', 'pending', 'key', 'book:' || isbn, 'src', 'book', 'signal', jsonb_build_object('score', b.score, 'loan_rank', b.loan_rank, 'hot', b.hot, 'adapt_n', b.adapt_n), 'at', now()));
  for x in select * from jsonb_array_elements(roles) loop
    if coalesce(length(trim(x->>'ch')),0) = 0 then continue; end if;
    insert into roles(topic_id, pos, ch, orig, descr, stage, kind, slot, gender)
    values (tid, i, left(trim(x->>'ch'), 40), null, '', 'dream', 'actor',
      case when (x->>'gender')::int = 1 then 'female' else 'male' end || case when coalesce((x->>'lead')::boolean, false) then '_lead' else '_sub' end,
      case when (x->>'gender')::int = 1 then 1 else 2 end);
    i := i + 1;
  end loop;
  update book_signal set status = 'topic', topic_id = tid where isbn13 = isbn;
  return tid;
end $$;

create or replace function public.book_skip(isbn text) returns void language plpgsql security definer set search_path to 'public' as $$
begin perform op_check(); update book_signal set status = 'skip' where isbn13 = isbn; end $$;
revoke execute on function public.book_admin_list() from anon;
revoke execute on function public.book_make(text,text,jsonb) from anon;
revoke execute on function public.book_skip(text) from anon;
