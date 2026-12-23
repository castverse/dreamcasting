-- 454: 공식 계정 게시물 승인함(12/23 David: 채널별 글을 게시 직전까지 준비하고 운영툴에서 승인)
-- 글은 sns_draft_put(서버 전용)으로 넣고, 승인과 게시 기록은 운영자만. 실제 게시는 하지 않음(표와 함수만)
create table if not exists public.sns_post(
  id bigint generated always as identity primary key,
  channel text not null check (channel in ('threads','x','instagram')),
  campaign text not null default '',
  seq int not null default 0,
  title text not null default '',
  body text not null check (length(body) between 1 and 2200),
  images jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array'),
  hint text,
  need text,
  status text not null default 'draft' check (status in ('draft','approved','posted','held')),
  url text,
  approved_at timestamptz, approved_by uuid references auth.users(id) on delete set null,
  posted_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (campaign, channel, seq)
);
alter table public.sns_post enable row level security;
revoke all on public.sns_post from public, anon, authenticated;
comment on table public.sns_post is '공식 계정 게시물 승인함. draft 승인 전, approved 승인함(올릴 수 있음), posted 올림, held 보류. need는 먼저 되어 있어야 할 것(app_config sns_ready의 열쇠)';

insert into public.app_config(k, v) values ('sns_ready', '{"exam":false}'::jsonb) on conflict (k) do nothing;

create or replace function public._sns_ready(p_need text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select p_need is null or coalesce((select (v->>p_need)::boolean from app_config where k = 'sns_ready'), false)
$$;

create or replace function public.sns_draft_put(p_campaign text, p_channel text, p_seq int, p_title text, p_body text, p_images jsonb default '[]', p_hint text default null, p_need text default null)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare r bigint;
begin
  insert into sns_post(campaign, channel, seq, title, body, images, hint, need)
  values (p_campaign, p_channel, p_seq, p_title, p_body, coalesce(p_images, '[]'), p_hint, p_need)
  on conflict (campaign, channel, seq) do update set title = excluded.title, body = excluded.body, images = excluded.images, hint = excluded.hint, need = excluded.need, updated_at = now()
    where sns_post.status = 'draft'
  returning id into r;
  if r is null then raise exception '이미 승인했거나 올린 글이라 바꾸지 않았어요'; end if;
  return r;
end $$;

create or replace function public.admin_sns_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return (select coalesce(jsonb_agg(to_jsonb(s) - 'approved_by' || jsonb_build_object('ready', _sns_ready(s.need)) order by s.seq, s.id), '[]'::jsonb)
    from (select * from sns_post order by created_at desc, id desc limit 200) s);
end $$;

-- p_act: approve(글을 고쳐 넣으면 그 글로 승인), back(승인 거두기, 보류 풀기), hold, posted(올린 뒤 기록)
create or replace function public.admin_sns_set(p_id bigint, p_act text, p_body text default null, p_url text default null) returns void language plpgsql security definer set search_path to 'public' as $$
declare u uuid; s sns_post; t text := nullif(btrim(coalesce(p_url, '')), '');
begin
  u := admin_check();
  select * into s from sns_post where id = p_id for update;
  if not found then raise exception '글을 찾지 못했어요'; end if;
  if p_act = 'approve' then
    if s.status <> 'draft' then raise exception '승인 전 글이 아니에요. 새로 고쳐 주세요'; end if;
    if not _sns_ready(s.need) then raise exception '먼저 준비되어야 할 것이 있어 아직 승인할 수 없어요'; end if;
    update sns_post set body = coalesce(nullif(btrim(p_body), ''), body), status = 'approved', approved_at = now(), approved_by = u, updated_at = now() where id = p_id;
  elsif p_act = 'back' then
    if s.status not in ('approved', 'held') then raise exception '되돌릴 수 없는 글이에요'; end if;
    update sns_post set status = 'draft', approved_at = null, approved_by = null, updated_at = now() where id = p_id;
  elsif p_act = 'hold' then
    if s.status <> 'draft' then raise exception '승인 전 글만 보류할 수 있어요'; end if;
    update sns_post set status = 'held', updated_at = now() where id = p_id;
  elsif p_act = 'posted' then
    if s.status <> 'approved' then raise exception '승인한 글만 기록할 수 있어요'; end if;
    if t is not null and t !~ '^https://(www\.)?(threads\.(com|net)|x\.com|twitter\.com|instagram\.com)/' then raise exception 'Threads, X, 인스타그램 게시물 주소를 넣어 주세요'; end if;
    update sns_post set status = 'posted', posted_at = now(), url = t, updated_at = now() where id = p_id;
  else raise exception '알 수 없는 동작이에요'; end if;
end $$;

revoke execute on function public._sns_ready(text), public.sns_draft_put(text, text, int, text, text, jsonb, text, text) from public, anon, authenticated;
revoke execute on function public.admin_sns_list(), public.admin_sns_set(bigint, text, text, text) from public, anon;
grant execute on function public.admin_sns_list(), public.admin_sns_set(bigint, text, text, text) to authenticated;
