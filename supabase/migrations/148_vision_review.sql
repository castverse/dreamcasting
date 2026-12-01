-- 148 비전 AI 검수
-- app_config 'vision' = {"on":true} 이면 팬 포스터는 'pending'으로 들어가고, Edge Function vision이 판정해 공개/숨김/운영자 검토로 보냄
-- 키(GEMINI_API_KEY 또는 ANTHROPIC_API_KEY)가 없으면 스위치를 켜지 않음. 꺼져 있으면 기존처럼 바로 공개

alter table fan_art drop constraint if exists fan_art_status_check;
alter table fan_art add constraint fan_art_status_check check (status in ('live','hidden','removed','pending'));
alter table fan_art add column if not exists vision jsonb, add column if not exists vision_at timestamptz;
alter table ext_cand add column if not exists vis jsonb;

insert into app_config(k, v) values ('vision', '{"on": false}'::jsonb) on conflict (k) do nothing;

create or replace function vision_on() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select (v->>'on')::boolean from app_config where k = 'vision'), false)
$$;

-- fanart_post: 서버 정의 기준으로 insert 문만 바꿈
do $$
declare d text := pg_get_functiondef('public.fanart_post'::regproc);
  a text := 'insert into fan_art(user_id, topic_id, path, caption, ai, picks) values (u, tid, fpath, left(trim(coalesce(cap,'''')), 100), coalesce(is_ai, false), pk) returning id into id_;';
  b text := 'insert into fan_art(user_id, topic_id, path, caption, ai, picks, status) values (u, tid, fpath, left(trim(coalesce(cap,'''')), 100), coalesce(is_ai, false), pk, case when vision_on() then ''pending'' else ''live'' end) returning id into id_;';
begin
  if position(a in d) = 0 then raise exception 'fanart_post anchor missing'; end if;
  execute replace(d, a, b);
end $$;

-- 피드: 공개 글 + 내가 올린 검수 대기 글
do $$
declare d text := pg_get_functiondef('public.fanart_feed'::regproc);
begin
  if position('where a.status = ''live'' and' in d) = 0 then raise exception 'fanart_feed anchor missing'; end if;
  d := replace(d, 'where a.status = ''live'' and', 'where (a.status = ''live'' or (a.status = ''pending'' and a.user_id = auth.uid())) and');
  d := replace(d, '''mine'', a.user_id = auth.uid(),', '''mine'', a.user_id = auth.uid(), ''st'', a.status,');
  execute d;
end $$;

-- 운영자 목록: 대기 글과 AI 판정 포함
do $$
declare d text := pg_get_functiondef('public.fanart_admin'::regproc);
begin
  if position('''nick'', p.nickname,' in d) = 0 then raise exception 'fanart_admin anchor missing'; end if;
  d := replace(d, '''nick'', p.nickname,', '''nick'', p.nickname, ''vision'', a.vision,');
  d := replace(d, 'order by a.status = ''hidden'' desc,', 'order by a.status = ''pending'' desc, a.status = ''hidden'' desc,');
  d := replace(d, 'a.reports > 0 or a.status = ''hidden'' or', 'a.reports > 0 or a.status in (''hidden'',''pending'') or');
  execute d;
end $$;

-- 서버 전용: 검수할 목록
create or replace function vision_todo(lim int default 10) returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('id', a.id, 'path', a.path, 'cap', a.caption, 'ai', a.ai, 'title', t.title,
      'names', (select jsonb_agg(e->>'name') from jsonb_array_elements(a.picks) e)) x
    from fan_art a join topics t on t.id = a.topic_id
    where a.status = 'pending' and a.vision is null
    order by a.created_at limit least(greatest(lim, 1), 30)) z
$$;

-- 서버 전용: 판정 반영. ok 공개, block 숨김(운영자가 되살릴 수 있음), review 대기 유지
create or replace function vision_set(aid bigint, verdict text, res jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if verdict not in ('ok','block','review') then raise exception 'bad verdict'; end if;
  update fan_art set vision = res || jsonb_build_object('verdict', verdict), vision_at = now(),
    status = case when status <> 'pending' then status when verdict = 'ok' then 'live' when verdict = 'block' then 'hidden' else 'pending' end
  where id = aid;
  if verdict = 'block' then
    insert into notices(user_id, kind, topic_id, body)
    select a.user_id, 'fanart', a.topic_id, '올려 주신 팬 포스터가 운영 기준 확인을 위해 잠시 비공개로 바뀌었어요. 운영자가 확인한 뒤 공개 여부를 정해요'
    from fan_art a where a.id = aid;
  end if;
end $$;

-- 서버 전용: 바깥 링크 후보 썸네일 판정
create or replace function vision_ext_todo(lim int default 20) returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'thumb', thumb, 'title', title)), '[]'::jsonb)
  from (select id, thumb, title from ext_cand where status = 'pending' and vis is null and thumb is not null order by found_at desc limit least(greatest(lim, 1), 40)) z
$$;
create or replace function vision_ext_set(cid bigint, res jsonb) returns void language sql security definer set search_path = public as $$
  update ext_cand set vis = res where id = cid
$$;

-- 운영자: 스위치
create or replace function vision_toggle(onoff boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  perform op_check();
  insert into app_config(k, v) values ('vision', jsonb_build_object('on', onoff)) on conflict (k) do update set v = excluded.v;
end $$;

-- ext_admin에 vis 추가
do $$
declare d text := pg_get_functiondef('public.ext_admin'::regproc);
begin
  if position('''why'', c.why,' in d) = 0 then raise exception 'ext_admin anchor missing'; end if;
  execute replace(d, '''why'', c.why,', '''why'', c.why, ''vis'', c.vis,');
end $$;

revoke execute on function vision_todo(int), vision_set(bigint, text, jsonb), vision_ext_todo(int), vision_ext_set(bigint, jsonb) from public, anon, authenticated;
grant execute on function vision_todo(int), vision_set(bigint, text, jsonb), vision_ext_todo(int), vision_ext_set(bigint, jsonb) to service_role;
grant execute on function vision_toggle(boolean), vision_on() to authenticated;
