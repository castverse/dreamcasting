-- SNS 초안 자동화와 승인 즉시 게시 (12/29 PT David: "모든 초안 준비까지 자동화하고 내가 승인하면 바로 게시")
-- 규칙: docs/rules/2026-12-30-sns-auto.md. 되돌리기: down/498_sns_auto.down.sql
-- 게시는 승인(approve) 한 곳에서만 시작됨. 초안을 만드는 쪽은 status draft만 넣을 수 있음
alter table public.sns_post
  add column if not exists kind text not null default 'post' check (kind in ('post','reply')),
  add column if not exists src jsonb not null default '{}'::jsonb,
  add column if not exists topic_id text,
  add column if not exists reply_to text,
  add column if not exists expires_at timestamptz,
  add column if not exists auto boolean not null default false,
  add column if not exists ext_id text,
  add column if not exists err text,
  add column if not exists skip_why text,
  add column if not exists posting_at timestamptz;
alter table public.sns_post drop constraint if exists sns_post_status_check;
alter table public.sns_post add constraint sns_post_status_check check (status in ('draft','approved','posting','posted','failed','held','expired'));
create unique index if not exists sns_post_reply_once on public.sns_post(channel, reply_to) where reply_to is not null;
comment on column public.sns_post.auto is '승인할 때 그 채널이 연결되어 있어 서버가 올리는 글. false면 예전처럼 사람이 직접 올림';

insert into public.app_config(k, v) values
  ('sns_auto', '{"on":true,"draft":true,"reply":false,"max_posts":2,"max_replies":5,"x_month_usd":10}'::jsonb),
  ('sns_conn', '{}'::jsonb) on conflict (k) do nothing;

-- 새로 받은 토큰 보관(60일마다 갱신). 서버 전용
create or replace function public.sns_tok(p_ch text) returns text language sql stable security definer set search_path to 'public' as $$
  select v from ops_secret where k = 'sns_tok_' || p_ch $$;
create or replace function public.sns_tok_put(p_ch text, p_v text) returns void language sql security definer set search_path to 'public' as $$
  insert into ops_secret(k, v) values ('sns_tok_' || p_ch, p_v) on conflict (k) do update set v = excluded.v $$;
create or replace function public.sns_conn_put(p_ch text, p_v jsonb) returns void language sql security definer set search_path to 'public' as $$
  insert into app_config(k, v) values ('sns_conn', jsonb_build_object(p_ch, p_v)) on conflict (k) do update set v = app_config.v || excluded.v $$;

create or replace function public._sns_cfg(p text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select v->p from app_config where k = 'sns_auto'), 'null'::jsonb) $$;

-- X는 글마다 돈이 듦(링크 있으면 0.20달러, 없으면 0.015달러로 셈). 이번 달 서버가 올린 글의 합
create or replace function public._sns_x_cost(p_body text) returns numeric language sql immutable as $$
  select case when p_body ~* '(https?://|castverse\.app)' then 0.20 else 0.015 end $$;
create or replace function public._sns_x_spent() returns numeric language sql stable security definer set search_path to 'public' as $$
  select coalesce(sum(_sns_x_cost(body)), 0) from sns_post where channel = 'x' and auto and status in ('approved','posting','posted','failed')
    and approved_at >= date_trunc('month', now()) $$;

-- 이 채널에 서버가 바로 올릴 수 있는지
create or replace function public._sns_can_post(p_channel text, p_kind text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((_sns_cfg('on'))::text = 'true', false)
     and coalesce((select v->p_channel->>'ok' = 'true' from app_config where k = 'sns_conn'), false)
     and (p_kind = 'post' or p_channel = 'threads') $$;

-- 승인 한 곳. 운영자 화면(admin_sns_set)과 스레드 승인 카드(sns_approve)가 함께 씀
create or replace function public._sns_approve(p_id bigint, p_by uuid, p_body text) returns boolean language plpgsql security definer set search_path to 'public' as $$
declare s sns_post; b text; a boolean;
begin
  select * into s from sns_post where id = p_id for update;
  if not found then raise exception '글을 찾지 못했어요'; end if;
  if s.status <> 'draft' then raise exception '승인 전 글이 아니에요. 새로 고쳐 주세요'; end if;
  if s.expires_at is not null and s.expires_at < now() then raise exception '하루가 지난 초안이라 올리지 않아요'; end if;
  if not _sns_ready(s.need) then raise exception '먼저 준비되어야 할 것이 있어 아직 승인할 수 없어요'; end if;
  b := coalesce(nullif(btrim(p_body), ''), s.body);
  if s.topic_id is not null and b ~ 'castverse\.app' and not topic_open(s.topic_id) then raise exception '이어지는 투표가 끝났어요. 링크를 빼거나 넘겨 주세요'; end if;
  a := _sns_can_post(s.channel, s.kind);
  if a and s.channel = 'x' and _sns_x_spent() + _sns_x_cost(b) > coalesce((_sns_cfg('x_month_usd'))::text::numeric, 0) then
    raise exception '이번 달 X 비용 한도를 넘어요';
  end if;
  update sns_post set body = b, status = 'approved', auto = a, err = null, approved_at = now(), approved_by = p_by, updated_at = now() where id = p_id;
  if a then perform _cron_call('snspost', jsonb_build_object('id', p_id), 140000); end if;
  return a;
end $$;

-- 스레드에서 David이 승인한 글만 부름(서버 전용)
create or replace function public.sns_approve(p_ids bigint[]) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare i bigint; r jsonb := '[]';
begin
  foreach i in array p_ids loop
    begin r := r || jsonb_build_object('id', i, 'auto', _sns_approve(i, null, null));
    exception when others then r := r || jsonb_build_object('id', i, 'err', sqlerrm); end;
  end loop;
  return r;
end $$;

-- 게시 함수가 한 건을 집음. 한 번 집은 글은 다시 집지 않아 두 번 올라가지 않음
create or replace function public.sns_claim(p_id bigint default null) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare s sns_post;
begin
  if coalesce((_sns_cfg('on'))::text, 'false') <> 'true' then return null; end if;
  select * into s from sns_post where status = 'approved' and auto and (p_id is null or id = p_id) order by approved_at, id limit 1 for update skip locked;
  if not found then return null; end if;
  if s.approved_at < now() - interval '6 hours' then
    update sns_post set status = 'failed', err = '승인한 지 6시간이 지나 올리지 않았어요', updated_at = now() where id = s.id; return jsonb_build_object('skip', s.id);
  end if;
  if s.topic_id is not null and s.body ~ 'castverse\.app' and not topic_open(s.topic_id) then
    update sns_post set status = 'failed', err = '올리기 직전에 투표가 끝나 멈췄어요', updated_at = now() where id = s.id; return jsonb_build_object('skip', s.id);
  end if;
  if s.kind = 'reply' and (select count(*) from sns_post where kind = 'reply' and status in ('posting','posted') and coalesce(posted_at, posting_at) > now() - interval '24 hours') >= coalesce((_sns_cfg('max_replies'))::text::int, 5) then
    update sns_post set status = 'failed', err = '하루 댓글 수를 채워 올리지 않았어요', updated_at = now() where id = s.id; return jsonb_build_object('skip', s.id);
  end if;
  update sns_post set status = 'posting', posting_at = now(), updated_at = now() where id = s.id;
  return jsonb_build_object('id', s.id, 'channel', s.channel, 'kind', s.kind, 'body', s.body, 'images', s.images, 'reply_to', s.reply_to);
end $$;

create or replace function public.sns_done(p_id bigint, p_ok boolean, p_url text default null, p_ext text default null, p_err text default null) returns void language sql security definer set search_path to 'public' as $$
  update sns_post set status = case when p_ok then 'posted' else 'failed' end, posted_at = case when p_ok then now() end,
    url = coalesce(p_url, url), ext_id = coalesce(p_ext, ext_id), err = left(p_err, 300), src = case when p_ok then src - 'text' else src end, updated_at = now()
  where id = p_id and status = 'posting' $$;

-- 하루 지난 초안은 버림(행은 남기고 남의 글 원문과 글쓴이는 비움). 멈춘 게시는 사람이 확인하게 함
create or replace function public.sns_sweep() returns void language plpgsql security definer set search_path to 'public' as $$
begin
  update sns_post set status = 'expired', src = src - 'text' - 'user', updated_at = now() where status = 'draft' and expires_at < now();
  update sns_post set status = 'failed', err = '올리는 중에 끊겼어요. 올라갔는지 그 앱에서 먼저 확인해 주세요', updated_at = now() where status = 'posting' and posting_at < now() - interval '10 minutes';
  if exists (select 1 from sns_post where status = 'approved' and auto and approved_at < now() - interval '2 minutes') then perform _cron_call('snspost', '{}'::jsonb, 140000); end if;
end $$;

-- 초안 재료: 지난 36시간 소식 중 열린 투표와 이어지는 것. 10일 안에 다룬 작품은 뺌. 사건 소식은 넣지 않음
create or replace function public.sns_news_cands() returns jsonb language sql stable security definer set search_path to 'public' as $$
  with n as (
    select i.id, i.kind, i.title, left(coalesce(i.summary, ''), 400) summary, i.url, i.source, i.pub, tid
    from news_item i, unnest(i.tids) tid
    where i.created_at > now() - interval '36 hours' and not coalesce(i.hidden, false) and i.kind <> 'incident'
  ), t as (
    select t.id, t.title, t.cat, coalesce(t.buzz, 0) buzz from topics t
    where t.id in (select tid from n) and topic_open(t.id) and t.closes_at > now() + interval '48 hours'
      and not exists (select 1 from sns_post p where p.topic_id = t.id and p.kind = 'post' and p.created_at > now() - interval '10 days')
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'cat', t.cat,
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'ch', r.ch, 'about', left(coalesce(r.descr, ''), 160)) order by r.pos), '[]') from roles r
      where r.topic_id = t.id and coalesce(r.stage, '') not in ('cast','actor') and (select count(*) from candidates c where c.role_id = r.id and coalesce(c.in_set, true)) >= 3),
    'news', (select jsonb_agg(to_jsonb(x) - 'tid') from (select * from n where n.tid = t.id order by n.pub desc nulls last limit 5) x)) order by t.buzz desc), '[]') from t $$;

-- 댓글 재료: 열린 투표와 고를 수 있는 배역
create or replace function public.sns_open_roles() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'cat', t.cat, 'roles',
    (select jsonb_agg(jsonb_build_object('id', r.id, 'ch', r.ch)) from roles r where r.topic_id = t.id and coalesce(r.stage, '') not in ('cast','actor')))), '[]')
  from topics t where topic_open(t.id) and t.closes_at > now() + interval '24 hours' $$;

-- 글에 배우 이름이 있는지. 세 글자 이상은 후보 풀 전체, 두 글자는 그 판의 후보와 원작 배우, 소식에 나온 이름만 봄
create or replace function public.sns_names_in(p_txt text, p_tid text default null) returns text[] language sql stable security definer set search_path to 'public' as $$
  select coalesce(array_agg(distinct nm), '{}') from (
    select name nm from cast_pool where length(name) >= 3 and position(name in p_txt) > 0
    union select btrim(split_part(c.name, '(', 1)) from candidates c join roles r on r.id = c.role_id where r.topic_id = p_tid
    union select btrim(split_part(r.orig, '(', 1)) from roles r where r.topic_id = p_tid and r.orig is not null
    union select unnest(i.names) from news_item i where p_tid = any(i.tids) and i.created_at > now() - interval '4 days'
  ) x where length(nm) >= 2 and position(nm in p_txt) > 0
    and not exists (select 1 from roles r join topics t on t.id = r.topic_id where t.id = p_tid and (position(nm in r.ch) > 0 or position(nm in t.title) > 0)) $$;

create or replace function public.sns_seen(p_ids text[], p_users text[]) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('ids', coalesce((select jsonb_agg(reply_to) from sns_post where reply_to = any(p_ids)), '[]'),
    'users', coalesce((select jsonb_agg(distinct src->>'user') from sns_post where kind = 'reply' and src->>'user' = any(p_users) and created_at > now() - interval '14 days'), '[]'),
    'today', (select count(*) from sns_post where kind = 'reply' and status not in ('expired','held','failed') and created_at > now() - interval '24 hours')) $$;

-- 초안 넣기. 본문의 {n}은 글 번호로 바꿈(글마다 방문을 세는 링크 표시). 항상 draft로만 들어감
create or replace function public.sns_auto_put(p jsonb) returns bigint language plpgsql security definer set search_path to 'public' as $$
declare r bigint;
begin
  insert into sns_post(campaign, channel, seq, title, body, images, hint, kind, src, topic_id, reply_to, expires_at)
  values (p->>'campaign', p->>'channel', (p->>'seq')::int, left(coalesce(p->>'title', ''), 120), p->>'body', coalesce(p->'images', '[]'), p->>'hint',
    coalesce(p->>'kind', 'post'), coalesce(p->'src', '{}'), p->>'topic_id', p->>'reply_to', now() + interval '24 hours')
  on conflict do nothing returning id into r;
  if r is not null then update sns_post set body = replace(body, '{n}', r::text) where id = r; end if;
  return r;
end $$;

create or replace function public.admin_sns_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return (select coalesce(jsonb_agg(to_jsonb(s) - 'approved_by' || jsonb_build_object('ready', _sns_ready(s.need), 'can', _sns_can_post(s.channel, s.kind),
      'late', s.status = 'draft' and s.expires_at < now(),
      'visits', case when s.status = 'posted' then (select jsonb_build_object('land', count(distinct sid) filter (where kind = 'share_land'), 'vote', count(distinct sid) filter (where kind = 'share_result'))
        from ux_events where kind in ('share_land','share_result') and created_at > s.posted_at and meta->>'s' = 'sns-' || case s.channel when 'threads' then 'th' when 'instagram' then 'ig' else 'x' end || '-' || s.id) end)
      order by s.created_at desc, s.seq, s.id), '[]'::jsonb)
    from (select * from sns_post where status <> 'expired' order by created_at desc, id desc limit 200) s);
end $$;

create or replace function public.admin_sns_conn(p_check boolean default false) returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  if p_check then perform _cron_call('snspost', '{"check":true}'::jsonb, 60000); end if;
  return jsonb_build_object('conn', (select v from app_config where k = 'sns_conn'), 'auto', (select v from app_config where k = 'sns_auto'), 'x_spent', _sns_x_spent());
end $$;
create or replace function public.admin_sns_switch(p_on boolean) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  update app_config set v = v || jsonb_build_object('on', p_on) where k = 'sns_auto';
end $$;

-- p_act: approve(글을 고쳐 넣으면 그 글로 승인, 연결된 채널은 바로 게시), back(승인 거두기, 보류나 실패한 글 다시 승인 전으로), hold, skip(넘기기, p_body에 이유), posted(직접 올린 뒤 기록)
create or replace function public.admin_sns_set(p_id bigint, p_act text, p_body text default null, p_url text default null) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid; s sns_post; t text := nullif(btrim(coalesce(p_url, '')), '');
begin
  u := admin_check();
  select * into s from sns_post where id = p_id for update;
  if not found then raise exception '글을 찾지 못했어요'; end if;
  if p_act = 'approve' then
    perform _sns_approve(p_id, u, p_body);
  elsif p_act = 'back' then
    if s.status not in ('approved', 'held', 'failed') then raise exception '되돌릴 수 없는 글이에요'; end if;
    if s.status = 'approved' and s.auto and s.approved_at > now() - interval '2 minutes' then raise exception '지금 올리는 중이에요. 잠시 뒤 다시 봐 주세요'; end if;
    update sns_post set status = 'draft', auto = false, err = null, skip_why = null, approved_at = null, approved_by = null,
      expires_at = case when expires_at is null then null else greatest(expires_at, now() + interval '6 hours') end, updated_at = now() where id = p_id;
  elsif p_act in ('hold', 'skip') then
    if s.status <> 'draft' then raise exception '승인 전 글만 넘길 수 있어요'; end if;
    update sns_post set status = 'held', skip_why = left(nullif(btrim(p_body), ''), 200), updated_at = now() where id = p_id;
  elsif p_act = 'posted' then
    if s.status not in ('approved', 'failed') then raise exception '승인한 글만 기록할 수 있어요'; end if;
    if t is not null and t !~ '^https://(www\.)?(threads\.(com|net)|x\.com|twitter\.com|instagram\.com)/' then raise exception 'Threads, X, 인스타그램 게시물 주소를 넣어 주세요'; end if;
    update sns_post set status = 'posted', posted_at = now(), url = t, err = null, src = src - 'text', updated_at = now() where id = p_id;
  else raise exception '알 수 없는 동작이에요'; end if;
end $$;

-- 예약: 10분마다 도는 채우기 묶음(_job_fill)에 조각으로. 01:30 UTC에 뉴스 초안과 연결 확인, 댓글 검색은 켜져 있을 때 2시간마다
create or replace function public._job_sns(p_h int default extract(hour from now() at time zone 'UTC')::int, p_m int default extract(minute from now())::int) returns text language plpgsql security definer set search_path to 'public' as $$
declare did text := 'sweep '; c jsonb := (select v from app_config where k = 'sns_auto');
begin
  perform sns_sweep();
  if coalesce(c->>'on', 'false') <> 'true' then return did; end if;
  if p_h = 1 and p_m / 10 = 1 then did := did || 'check '; perform _cron_call('snspost', '{"check":true}'::jsonb, 60000); end if;
  if p_h = 1 and p_m / 10 = 3 and c->>'draft' = 'true' then did := did || 'news '; perform _cron_call('snsdraft', '{"mode":"news"}'::jsonb, 145000); end if;
  if p_h % 2 = 0 and p_m / 10 = 4 and c->>'reply' = 'true' and _sns_can_post('threads', 'reply') then did := did || 'reply '; perform _cron_call('snsdraft', '{"mode":"reply"}'::jsonb, 145000); end if;
  return did;
end $$;

do $do$ declare d text := pg_get_functiondef('public._job_fill(integer)'::regprocedure); begin
  if d !~ '_job_sns' then
    d := replace(d, '  return did;', E'  perform _job_try(''sns'', ''select public._job_sns()'');\n  return did;');
    if d !~ '_job_sns' then raise exception '_job_fill에 끼우지 못함'; end if;
    execute d;
  end if;
end $do$;

do $do$ declare f text; begin
  foreach f in array array['sns_tok(text)','sns_tok_put(text,text)','sns_conn_put(text,jsonb)','_sns_cfg(text)','_sns_x_cost(text)','_sns_x_spent()','_sns_can_post(text,text)','_sns_approve(bigint,uuid,text)','sns_approve(bigint[])','sns_claim(bigint)','sns_done(bigint,boolean,text,text,text)','sns_sweep()','sns_news_cands()','sns_open_roles()','sns_names_in(text,text)','sns_seen(text[],text[])','sns_auto_put(jsonb)','_job_sns(int,int)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
  foreach f in array array['admin_sns_list()','admin_sns_set(bigint,text,text,text)','admin_sns_conn(boolean)','admin_sns_switch(boolean)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $do$;
