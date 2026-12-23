-- 배역 사진을 배우 프로필 대신 그 작품 속 모습으로(12/22 David "드라마와 영화 모두"). 규칙: docs/rules/2026-12-23-role-photo.md
-- 사진 목록은 tools/role_pic.json(사람이 한 장씩 보고 고른 것), 넣는 함수는 _role_pic_load
create table if not exists public.role_pic (
  k text primary key,          -- 작품 + 배역 이름(_role_key). 같은 작품의 다른 판 배역도 같은 사진
  url text not null,           -- TVmaze 원본 주소 또는 TMDB 장면 사진(w780)
  w int not null, h int not null,
  fx real, fy real, fw real, fh real, ex real, ey real,  -- 얼굴 위치(원본 대비 0~1)
  cw int not null,             -- 7:9로 잘랐을 때 폭(원본 픽셀). 작으면 큰 화면에 쓰지 않음
  src text not null, credit text,  -- 출처 이름과 출처 페이지
  ok boolean not null default true, note text, at timestamptz not null default now());
alter table public.role_pic enable row level security;
revoke all on public.role_pic from anon, authenticated;

create or replace function public._role_key(p_wkey text, p_title text, p_ch text) returns text language sql immutable set search_path to 'public' as $$
  select coalesce(p_wkey, p_title) || '|' || regexp_replace(regexp_replace(p_ch, '\s*\(.*\)$', ''), '\s+', '', 'g') $$;

create or replace function public._role_pic_load(rows jsonb) returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  insert into role_pic(k,url,w,h,fx,fy,fw,fh,ex,ey,src,credit,cw)
  select distinct on (1) _role_key(topic_tmdb_key(t.work), t.title, r.ch), x->>1, (x->>2)::int, (x->>3)::int, (x->>4)::real, (x->>5)::real, (x->>6)::real, (x->>7)::real, (x->>8)::real, (x->>9)::real, x->>10, x->>11, (x->>12)::int
    from jsonb_array_elements(rows) x join roles r on r.id = (x->>0)::bigint join topics t on t.id = r.topic_id
    where x->>1 ~ '^https://(static\.tvmaze\.com|image\.tmdb\.org)/' order by 1, (x->>12)::int desc
  on conflict (k) do update set url = excluded.url, w = excluded.w, h = excluded.h, fx = excluded.fx, fy = excluded.fy, fw = excluded.fw, fh = excluded.fh, ex = excluded.ex, ey = excluded.ey, src = excluded.src, credit = excluded.credit, cw = excluded.cw, at = now();
  get diagnostics n = row_count;
  -- 얼굴 맞춤(live_photo.js)과 얼굴 잘림 검사가 읽는 표에도
  insert into img_face(path,w,h,fx,fy,fw,fh,ex,ey,n) select distinct on (1) case when src = 'tvmaze' then 'tvm_' else '' end || regexp_replace(url, '^.*/', ''), w,h,fx,fy,fw,fh,ex,ey,1 from role_pic
  on conflict (path) do update set w = excluded.w, h = excluded.h, fx = excluded.fx, fy = excluded.fy, fw = excluded.fw, fh = excluded.fh, ex = excluded.ex, ey = excluded.ey, n = 1;
  return n;
end $$;
revoke all on function public._role_pic_load(jsonb) from public, anon, authenticated;

insert into app_config(k, v) values ('role_pic', '{"on":false}') on conflict (k) do nothing;
insert into partners(id, name, kind, domains, utm, active) values ('tvmaze', 'TVmaze', 'info', '{www.tvmaze.com}', false, true) on conflict (id) do nothing;

create or replace function public._role_pic_j(p_k text) returns jsonb language sql stable set search_path to 'public' as $$
  select jsonb_build_object('u', url, 'f', jsonb_build_array(w,h,fx,fy,fw,fh,ex,ey,1), 'cw', cw, 'c', credit) from role_pic where k = p_k and ok $$;

-- rp: 스위치가 켜져 있으면 사진(없으면 null이라 화면이 포스터를 씀), 꺼져 있으면 칸 자체가 없어 예전 화면
create or replace function public._arc_role_j(v _arc_role_v) returns jsonb language sql stable set search_path to 'public' as $$
  select jsonb_build_object('id', v.id, 'ch', v.ch, 'o', v.orig, 'op', v.orig_pid, 'img', _arc_face(v.orig_pid), 't', v.title, 'y', v.y, 'po', v.poster, 'rt', v.rtype)
    || case when (select (c.v->>'on')::boolean from app_config c where c.k = 'role_pic') then jsonb_build_object('rp', _role_pic_j(_role_key(v.wkey, v.title, v.ch))) else '{}'::jsonb end $$;

-- 첫 방문 "누구부터 캐스팅해 볼까요?"의 배역 카드용. 스위치가 꺼져 있으면 null
create or replace function public.role_pics(p_rids bigint[]) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when (select (c.v->>'on')::boolean from app_config c where c.k = 'role_pic') then
    coalesce((select jsonb_object_agg(r.id, _role_pic_j(_role_key(topic_tmdb_key(t.work), t.title, r.ch))) from roles r join topics t on t.id = r.topic_id where r.id = any(p_rids[1:40])), '{}') end $$;
revoke all on function public.role_pics(bigint[]) from public;
grant execute on function public.role_pics(bigint[]) to anon, authenticated, service_role;

-- 오늘의 도감 배역 카드는 크게 보여 주므로 선명한 작품 속 사진이 있는 배역만
do $do$ declare f text := pg_get_functiondef('public._arc_today_calc(date)'::regprocedure);
  a text := $a$_arc_face(v.orig_pid) is not null and not exists (select 1 from arc_img_small m where m.path = _arc_face(v.orig_pid))$a$; g text;
begin
  if f like '%role_pic%' then return; end if;
  g := replace(f, a, $b$exists (select 1 from role_pic rp where rp.k = _role_key(v.wkey, v.title, v.ch) and rp.ok and rp.cw >= 600)$b$);
  if g = f then raise exception '_arc_today_calc가 바뀌어 있음'; end if;
  execute g;
end $do$;

-- 배우 이름이 빈 글자인 배역 11개가 별칭이 빈 글자인 사람에게 잘못 이어져 있던 것(출연진이 정해지지 않은 예정작)
update people set aliases = array_remove(aliases, '') where '' = any(aliases);
update roles set orig = null where orig = '';
-- 배우 이름은 있는데 이어지지 않은 배역 중, 같은 작품 출연진에 같은 이름이 있고 그 사람이 우리 표에 있는 것
update roles r set orig_pid = z.pid from (select r2.id, min(p.id) pid from roles r2 join topics t on t.id = r2.topic_id join ip_cast c on c.key = topic_tmdb_key(t.work) and c.name = r2.orig join people p on p.tmdb_id = c.tmdb_person and p.merged_into is null
  where r2.orig_pid is null and btrim(r2.orig) <> '' group by 1 having count(distinct p.id) = 1) z where r.id = z.id;

-- 배역 도감 순서: 작품 속 사진이 있는 배역 먼저(예전에는 배우와 이어진 배역 먼저)
do $do$ declare f text := pg_get_functiondef('public.arc_roles(text,integer,integer)'::regprocedure); g text; begin
  if f like '%role_pic%' then return; end if;
  g := replace(f, '(order by (r.orig_pid is not null) desc', '(order by exists (select 1 from role_pic rp where rp.k = _role_key(r.wkey, r.title, r.ch) and rp.ok) desc');
  if g = f then raise exception 'arc_roles가 바뀌어 있음'; end if; execute g; end $do$;
