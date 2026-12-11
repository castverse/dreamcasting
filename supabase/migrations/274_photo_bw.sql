-- 274 배우 사진은 컬러를 먼저(12/11 David: 컬러가 없거나 공식 사진이 흑백이면 흑백 그대로). VS 고르기 전 흑백 규칙은 화면 효과라 그대로
-- 예약 작업 "Castverse 배우 사진 얼굴 위치 채우기"가 tools/color_photo.py로: 열린 판 후보 배우의 지금 사진을 내려받아 채도로 흑백을 가리고,
-- 흑백이면 Edge Function pimg로 같은 배우의 다른 TMDB 사진을 보고 컬러 사진이 있으면 actor_meta.photo로 바꿈(컬러가 없으면 그대로)
-- actor_meta.note에 '흑백 유지'가 있으면 건드리지 않음(공식 흑백 사진을 쓰기로 정한 배우)
create table if not exists photo_bw (name text primary key, url text, sat real, bw boolean, alt text, at timestamptz default now());
alter table photo_bw enable row level security;

create or replace function photo_bw_todo(lim int default 300) returns table(name text, tmdb_id bigint, url text) language sql stable security definer set search_path to 'public' as $$
  with c as (
    select distinct p.name, p.tmdb_id from candidates cd join roles ro on ro.id = cd.role_id join topics t on t.id = ro.topic_id join people p on p.id = cd.person_id
    where cd.in_set and p.tmdb_id is not null and t.opens_at <= now() and (t.closes_at is null or t.closes_at > now())
    union select p.name, p.tmdb_id from fl_price f join people p on p.id = f.person_id where p.tmdb_id is not null),
  u as (select c.name, c.tmdb_id, coalesce('https://image.tmdb.org/t/p/w185' || am.photo, tc.url) url, am.note
        from c left join actor_meta am on am.name = c.name and am.ok left join tmdb_cache tc on tc.k = 'p:' || c.name)
  select u.name, u.tmdb_id, u.url from u left join photo_bw b on b.name = u.name
  where u.url like 'https://image.tmdb.org/%' and coalesce(u.note, '') not like '%흑백 유지%'
    and (b.name is null or b.url is distinct from regexp_replace(u.url, '/t/p/[a-z0-9]+/', '/t/p/w185/'))
  limit lim
$$;
grant execute on function photo_bw_todo(int) to anon, authenticated;

create or replace function photo_bw_put(tok text, rows jsonb) returns int language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; n int := 0;
begin
  if tok is null or tok <> (select v from ops_secret where k = 'face_tok') then raise exception 'no'; end if;
  for r in select jsonb_array_elements(rows) loop
    insert into photo_bw(name, url, sat, bw, alt, at) values (r->>'name', regexp_replace(r->>'url', '/t/p/[a-z0-9]+/', '/t/p/w185/'), (r->>'sat')::real, (r->>'bw')::boolean, nullif(r->>'alt', ''), now())
    on conflict (name) do update set url = excluded.url, sat = excluded.sat, bw = excluded.bw, alt = excluded.alt, at = now();
    if (r->>'bw')::boolean and coalesce(r->>'alt', '') ~ '^/[A-Za-z0-9]+\.(jpg|png)$' then
      insert into actor_meta(name, tmdb_id, photo, ok, note, updated_at)
      values (r->>'name', nullif(r->>'tmdb_id', '')::bigint, r->>'alt', true, '흑백 대신 컬러 사진(자동 ' || to_char(now(), 'MM/DD') || ')', now())
      on conflict (name) do update set photo = excluded.photo, face = null, ok = true,
        note = trim(coalesce(actor_meta.note, '') || ' ' || excluded.note), updated_at = now()
      where coalesce(actor_meta.note, '') not like '%흑백 유지%';
      -- 새 사진의 바뀐 주소로 다시 검사하지 않게 기록도 새 주소로
      update photo_bw set url = 'https://image.tmdb.org/t/p/w185' || (r->>'alt'), bw = false where name = r->>'name';
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
grant execute on function photo_bw_put(text, jsonb) to anon, authenticated;
-- 적용 기록(12/11): backup_table('actor_meta') 뒤 tools/color_photo.py 첫 실행 987명 검사, 흑백 8명 중 컬러가 있는 4명(오태경, 양경원, 권승우, 임주환)을 바꿈,
-- 컬러가 없는 4명(노재원, 박은석, 이주빈, 김신비)은 흑백 그대로. 정유진(TMDB 1554866)은 David 요청으로 1000x1500 사진으로 바꿈
