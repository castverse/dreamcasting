-- 282 배우 사진 컬러 우선 넓히기(12/11 David: 일부러 효과를 준 사진이 아니면 컬러. DB에 흑백뿐이면 다른 출처에서)
-- 1) 검사 범위: 열린 판 후보만 → 모든 판 후보(in_set), 리그 시장, 팬이 있는 배우, actor_meta 배우
-- 2) TMDB에 컬러가 없으면 위키미디어 공용(Edge Function pimg {commons}) 자유 라이선스 사진을 actor_meta.photo에 전체 주소로 저장하고
--    출처(작성자, 라이선스, 원본 주소)를 actor_meta.credit에. 화면은 배우 페이지에 출처 한 줄
-- 3) actor_meta.note에 '흑백 유지'가 있으면 그대로(일부러 흑백을 쓰기로 정한 배우)
alter table actor_meta add column if not exists credit jsonb;

create or replace function photo_bw_todo(lim int default 300) returns table(name text, tmdb_id bigint, url text) language sql stable security definer set search_path to 'public' as $$
  with c as (
    select distinct p.name, p.tmdb_id from candidates cd join people p on p.id = cd.person_id where cd.in_set and p.tmdb_id is not null
    union select p.name, p.tmdb_id from fl_price f join people p on p.id = f.person_id where p.tmdb_id is not null
    union select p.name, p.tmdb_id from fan_follows ff join people p on p.id = ff.person_id where p.tmdb_id is not null
    union select am.name, am.tmdb_id from actor_meta am where am.ok and am.tmdb_id is not null),
  u as (select c.name, max(c.tmdb_id) tmdb_id, max(coalesce(case when am.photo like '/%' then 'https://image.tmdb.org/t/p/w185' || am.photo end, tc.url)) url, max(am.note) note
        from c left join actor_meta am on am.name = c.name and am.ok left join tmdb_cache tc on tc.k = 'p:' || c.name group by c.name)
  select u.name, u.tmdb_id, u.url from u left join photo_bw b on b.name = u.name
  where u.url like 'https://image.tmdb.org/%' and coalesce(u.note, '') not like '%흑백 유지%'
    and (b.name is null or b.url is distinct from regexp_replace(u.url, '/t/p/[a-z0-9]+/', '/t/p/w185/'))
  limit lim
$$;
grant execute on function photo_bw_todo(int) to anon, authenticated;

create or replace function photo_bw_put(tok text, rows jsonb) returns int language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; n int := 0; v_alt text; tm boolean; cm boolean;
begin
  if tok is null or tok <> (select v from ops_secret where k = 'face_tok') then raise exception 'no'; end if;
  for r in select jsonb_array_elements(rows) loop
    v_alt := nullif(r->>'alt', '');
    tm := coalesce(v_alt, '') ~ '^/[A-Za-z0-9]+\.(jpg|png)$';
    cm := coalesce(v_alt, '') ~ '^https://(upload|thumb)\.wikimedia\.org/wikipedia/commons/[^?#\s]+\.(jpe?g|png|JPE?G|PNG)$' and r ? 'credit';
    insert into photo_bw(name, url, sat, bw, alt, at) values (r->>'name', regexp_replace(r->>'url', '/t/p/[a-z0-9]+/', '/t/p/w185/'), (r->>'sat')::real, (r->>'bw')::boolean, v_alt, now())
    on conflict (name) do update set url = excluded.url, sat = excluded.sat, bw = excluded.bw, alt = excluded.alt, at = now();
    if (r->>'bw')::boolean and (tm or cm) then
      insert into actor_meta(name, tmdb_id, photo, ok, note, credit, updated_at)
      values (r->>'name', nullif(r->>'tmdb_id', '')::bigint, v_alt, true,
              case when cm then '흑백 대신 컬러 사진(위키미디어 공용, 자동 ' else '흑백 대신 컬러 사진(자동 ' end || to_char(now(), 'MM/DD') || ')',
              case when cm then jsonb_build_object('by', left(r->'credit'->>'by', 120), 'lic', left(r->'credit'->>'lic', 40), 'page', left(r->'credit'->>'page', 300), 'src', 'Wikimedia Commons') end, now())
      on conflict (name) do update set photo = excluded.photo, face = null, ok = true, credit = excluded.credit,
        note = trim(coalesce(actor_meta.note, '') || ' ' || excluded.note), updated_at = now()
      where coalesce(actor_meta.note, '') not like '%흑백 유지%';
      update photo_bw set url = case when tm then 'https://image.tmdb.org/t/p/w185' || v_alt else v_alt end, bw = false where name = r->>'name';
      -- 화면 대부분은 tmdb_cache p:이름을 쓰므로 같이 바꾸고 검수 끝난 값(2099)으로 고정
      if coalesce((select note from actor_meta where name = r->>'name'), '') not like '%흑백 유지%' then
        insert into tmdb_cache(k, url, updated_at) values ('p:' || (r->>'name'), case when tm then 'https://image.tmdb.org/t/p/w342' || v_alt else v_alt end, '2099-01-01')
        on conflict (k) do update set url = excluded.url, updated_at = excluded.updated_at;
      end if;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
grant execute on function photo_bw_put(text, jsonb) to anon, authenticated;

-- 274에서 바꾼 컬러 사진과 정유진 고화질 사진이 tmdb_cache에는 반영되지 않아 화면 대부분에서 예전 흑백 사진이 나오던 것을 맞춤
update tmdb_cache tc set url = 'https://image.tmdb.org/t/p/w342' || am.photo, updated_at = '2099-01-01'
from actor_meta am where tc.k = 'p:' || am.name and am.ok and am.photo like '/%' and substring(tc.url from '[^/]+$') <> substring(am.photo from '[^/]+$');
-- 사진 출처 링크가 go를 거치도록 partners에 commons(commons.wikimedia.org, kind info) 추가
insert into partners(id, name, kind, domains, utm, active) values ('commons', '위키미디어 공용', 'info', array['commons.wikimedia.org'], false, true) on conflict (id) do nothing;
