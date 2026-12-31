-- 521 공유 카드에 배우 사진과 작품 포스터(12/30 PT David "네, 공개된 사진만 넣기", "작품 포스터도 같이 넣어줘")
-- 사진은 위키데이터에서 TMDB 번호가 같은 사람의 대표 사진 중 다시 써도 되는 라이선스만. 원본은 비공개 버킷 sharephoto, 찍은 사람은 여기
create table if not exists public.share_photo(
  pid bigint primary key references public.people(id) on delete cascade,
  st text not null default 'wait' check (st in ('wait','ok','none','bad','off')), -- wait 얼굴 확인 전, none 공개 사진 없음, bad 못 쓰는 사진, off 내림
  url text, page text, author text, lic text, birth date, -- birth: 위키데이터 생일(people.birth가 빈 배우의 나이 확인용)
  w int, h int, fx real, fy real, fw real, fh real,
  at timestamptz not null default now());
alter table public.share_photo enable row level security;
revoke all on public.share_photo from public, anon, authenticated;
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('sharephoto','sharephoto',false,1000000,'{image/jpeg}') on conflict (id) do nothing;

alter table public.share_card add column if not exists pids bigint[] not null default '{}', add column if not exists req jsonb, add column if not exists redo boolean not null default false;
create index if not exists share_card_redo on public.share_card(code) where redo;
create index if not exists share_card_pids on public.share_card using gin(pids);

-- 열린 판 후보 중 아직 찾아보지 않은 배우(없음은 60일 뒤 다시)
create or replace function public.share_photo_need(p_lim int default 200)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(jsonb_build_object('pid', id, 'tmdb', tmdb_id)), '[]'::jsonb) from (
    select distinct p.id, p.tmdb_id from topics t join roles r on r.topic_id = t.id join candidates c on c.role_id = r.id and c.in_set join people p on p.id = c.person_id
    where t.opens_at <= now() and (t.closes_at is null or t.closes_at > now()) and p.tmdb_id is not null and p.merged_into is null and not coalesce(p.blocked, false)
      and not exists (select 1 from share_photo s where s.pid = p.id and not (s.st = 'none' and s.at < now() - interval '60 days'))
    order by p.id limit greatest(1, least(p_lim, 400))) z
$function$;

-- 이 배우의 사진을 써도 되는지: 확인한 사진이 있고, 내려 달라는 요청이 없고, 같은 이름이 없고, 만 19세 이상인 것이 확인될 때만
create or replace function public._share_photo_ok(p_pid bigint)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select exists (select 1 from share_photo s join people p on p.id = s.pid where s.pid = p_pid and s.st = 'ok' and p.merged_into is null and not coalesce(p.blocked, false)
    and greatest(p.birth, s.birth) <= current_date - interval '19 years' and not _name_amb(p.name)
    and not exists (select 1 from likeness_optout o where o.name = p.name or o.name = p.name_en or o.name = any(coalesce(p.aliases, '{}'))))
$function$;

create or replace function public.share_card_src(p_tid text, p_rows jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare t record; x record; r record; nm text; v_pid bigint; ph jsonb; o jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 1 and 20 then return null; end if;
  select id, title, cat, work->>'poster' as poster, '상상 캐스팅' = any(coalesce(tags, '{}')) as imag into t from topics where id = p_tid and opens_at <= now(); -- 아직 열지 않은 초안 제목이 새지 않게
  if not found then return null; end if;
  for x in select * from jsonb_to_recordset(p_rows) as j(rid bigint, name text, keep boolean) loop
    select id, ch into r from roles where id = x.rid and topic_id = t.id;
    if not found then return null; end if;
    nm := null; v_pid := null; ph := null;
    if not coalesce(x.keep, false) then
      if exists (select 1 from people where name = x.name and blocked) then return null; end if;
      select c.name, c.person_id into nm, v_pid from candidates c where c.role_id = r.id and c.name = x.name limit 1;
      if nm is null then select p.name, p.id into nm, v_pid from people p where p.name = x.name and p.merged_into is null limit 1; end if;
      if nm is null then return null; end if;
      if v_pid is not null and not t.imag and _share_photo_ok(v_pid) then
        select jsonb_build_object('pid', s.pid, 'w', s.w, 'h', s.h, 'fx', s.fx, 'fy', s.fy, 'fw', s.fw, 'fh', s.fh, 'by', s.author, 'lic', s.lic) into ph from share_photo s where s.pid = v_pid;
      end if;
    end if;
    o := o || jsonb_build_object('rid', r.id, 'ch', r.ch, 'name', nm, 'ph', ph);
  end loop;
  return jsonb_build_object('tid', t.id, 'title', t.title, 'cat', t.cat, 'poster', t.poster, 'rows', o);
end $function$;

create or replace function public.share_card_get(p_code text)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$ select jsonb_build_object('tid', tid, 'rid', rid, 'title', title, 'descr', descr, 'img', img) from share_card where code = p_code and not redo $function$;

-- 사진을 내리면 그 배우가 든 카드를 모두 이름만 있는 그림으로 바로 다시 그림
create or replace function public._share_photo_down() returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare ids bigint[]; n int;
begin
  if tg_table_name = 'share_photo' then ids := array[new.pid];
  else select array_agg(id) into ids from people p where new.name = p.name or new.name = p.name_en or new.name = any(coalesce(p.aliases, '{}')); end if;
  update share_card set redo = true where pids && ids;
  get diagnostics n = row_count;
  if n > 0 then perform _cron_call('sharecard', '{"redo":true}', 140000); end if;
  return new;
end $function$;
drop trigger if exists share_photo_down on public.share_photo;
create trigger share_photo_down after update of st on public.share_photo for each row when (old.st = 'ok' and new.st <> 'ok') execute function public._share_photo_down();
drop trigger if exists share_optout_down on public.likeness_optout;
create trigger share_optout_down after insert or update on public.likeness_optout for each row execute function public._share_photo_down();

-- 사진을 채우는 도구(tools/share_photo.py)의 표. ops_secret share_photo_sha에 해시만 둠
create or replace function public.share_photo_key(p_t text)
 returns boolean language sql stable security definer set search_path to 'public', 'extensions'
as $function$ select length(p_t) >= 32 and exists (select 1 from ops_secret where k = 'share_photo_sha' and v = encode(digest(p_t, 'sha256'), 'hex')) $function$;

revoke all on function public.share_photo_need(int), public._share_photo_ok(bigint), public.share_card_src(text, jsonb), public._share_photo_down(), public.share_photo_key(text) from public, anon, authenticated;
grant execute on function public.share_photo_need(int), public._share_photo_ok(bigint), public.share_card_src(text, jsonb), public.share_photo_key(text) to service_role;
grant select, insert, update on public.share_photo to service_role;

-- 다시 그리기가 실패했을 때를 위해 10분 묶음에 한 조각
do $do$
declare d text := (select pg_get_functiondef(oid) from pg_proc where proname = '_job_fill' and pronamespace = 'public'::regnamespace);
begin
  if position('''cardredo''' in d) = 0 then
    if position('  perform _job_try(''sns''' in d) = 0 then raise exception '_job_fill 모양이 바뀜'; end if;
    execute replace(d, '  perform _job_try(''sns''', '  perform _job_try(''cardredo'', $q$select public._cron_call(''sharecard'', ''{"redo":true}'', 140000) where exists (select 1 from public.share_card where redo)$q$);' || chr(10) || '  perform _job_try(''sns''');
  end if;
end $do$;
