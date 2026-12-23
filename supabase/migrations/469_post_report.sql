-- 469 글 신고와 숨김(12/23). 세상을 떠난 배우에 관한 글은 신고 1건, 그 밖의 글은 3건이면 숨김. 지우지 않고 숨기며 운영 화면에서 되살림.
-- 건수는 app_config post_report {"mem":1,"other":3}. 되돌리기 down/469_post_report.down.sql
create table if not exists public.post_report(
  kind text not null check (kind in ('fan','talk')), ref bigint not null,
  user_id uuid not null references auth.users(id) on delete cascade, why text, at timestamptz not null default now(),
  primary key (kind, ref, user_id));
create table if not exists public.post_hide(
  kind text not null check (kind in ('fan','talk')), ref bigint not null, mem boolean not null default false,
  status text not null default 'open' check (status in ('open','hidden','kept','confirmed')),
  hidden_at timestamptz, decided_at timestamptz, decided_by uuid references auth.users(id) on delete set null,
  primary key (kind, ref));
alter table public.post_report enable row level security;
alter table public.post_hide enable row level security;
revoke all on public.post_report, public.post_hide from public, anon, authenticated;
insert into app_config(k, v) values ('post_report', '{"mem":1,"other":3}') on conflict (k) do nothing;

-- 고인에 관한 글인가: 고인의 팬 글, 고인이 연기한 배역이나 고인 후보에 붙은 글, 배역을 고르지 않은 글인데 그 판에 고인이 연기한 배역이 있음, 본문에 고인 이름(세 글자 이상)이 나옴
create or replace function public._post_mem(p_kind text, p_ref bigint) returns boolean
language plpgsql stable security definer set search_path to 'public' as $f$
declare v_body text; v_mem boolean := false; c record; v_root bigint;
begin
  if p_kind = 'fan' then
    select f.body, p.died is not null into v_body, v_mem from fan_posts f join people p on p.id = f.person_id where f.id = p_ref;
  else
    select * into c from thread_comments where id = p_ref;
    v_body := c.body; v_root := c.parent_id;
    if v_root is not null and c.role_id is null then select role_id, cand_id into c.role_id, c.cand_id from thread_comments where id = v_root; end if;
    v_mem := exists (select 1 from roles r join people p on p.id = r.orig_pid where p.died is not null and r.topic_id = c.topic_id and (c.role_id is null or r.id = c.role_id))
      or exists (select 1 from candidates k join people p on p.id = k.person_id where k.id = c.cand_id and p.died is not null);
  end if;
  return coalesce(v_mem, false) or exists (select 1 from people p where p.died is not null and p.merged_into is null and char_length(p.name) >= 3 and strpos(coalesce(v_body, ''), p.name) > 0);
end $f$;

-- 숨기기와 되살리기. 토론 글의 hidden은 비추천으로 접힌 글(펼쳐 볼 수 있음)이라 쓰지 않고 deleted로 안 보이게 함(줄은 그대로 남음)
create or replace function public._post_show(p_kind text, p_ref bigint, p_on boolean) returns void
language plpgsql security definer set search_path to 'public' as $f$
begin
  if p_kind = 'fan' then update fan_posts set hidden = not p_on where id = p_ref;
  else update thread_comments set deleted = not p_on where id = p_ref; end if;
end $f$;

create or replace function public.post_report(p_kind text, p_id bigint, p_why text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := me(); au uuid; n int; need int; m boolean; h post_hide; cfg jsonb; hid boolean := false;
begin
  if p_kind = 'fan' then select user_id into au from fan_posts where id = p_id and not hidden;
  elsif p_kind = 'talk' then select user_id into au from thread_comments where id = p_id and not deleted; end if;
  if au is null then raise exception '이미 숨겼거나 없는 글이에요'; end if;
  if au = u then raise exception '내 글은 신고할 수 없어요'; end if;
  if (select count(*) from public.post_report r where r.user_id = u and r.at > now() - interval '1 day') >= 10 then raise exception '오늘은 신고를 더 받을 수 없어요. 내일 다시 알려 주세요'; end if;
  insert into public.post_report(kind, ref, user_id, why) values (p_kind, p_id, u, left(btrim(coalesce(p_why, '')), 200)) on conflict do nothing;
  m := _post_mem(p_kind, p_id);
  insert into post_hide(kind, ref, mem) values (p_kind, p_id, m) on conflict (kind, ref) do update set mem = excluded.mem;
  select * into h from post_hide where kind = p_kind and ref = p_id for update;
  select count(*) into n from public.post_report r where r.kind = p_kind and r.ref = p_id;
  select v into cfg from app_config where k = 'post_report';
  need := greatest(1, case when m then coalesce((cfg->>'mem')::int, 1) else coalesce((cfg->>'other')::int, 3) end);
  -- 운영자가 보고 되살린 글(kept)은 신고로 다시 숨기지 않음
  if h.status = 'open' and n >= need then
    perform _post_show(p_kind, p_id, false);
    update post_hide set status = 'hidden', hidden_at = now() where kind = p_kind and ref = p_id;
    insert into notices(user_id, kind, body, link) select id, 'report', case when m then '세상을 떠난 배우에 관한 글이 신고로 숨겨졌어요. 확인해 주세요' else '신고가 모여 숨겨진 글이 있어요. 확인해 주세요' end, 'admin.html#bug' from profiles where is_admin;
    hid := true;
  end if;
  return jsonb_build_object('hidden', hid);
end $f$;

create or replace function public.admin_post_reports(p_all boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
begin
  perform op_check();
  return coalesce((select jsonb_agg(to_jsonb(z) order by z.status = 'hidden' desc, z.last desc) from (
    select h.kind, h.ref, h.mem, h.status, h.hidden_at, coalesce(f.body, c.body) body, coalesce(pf.nickname, pc.nickname) nick,
      case when h.kind = 'fan' then pe.name else t.title end place, case when h.kind = 'fan' then '#a/' || pe.name || '~' || pe.id else '#' || c.topic_id || '/talk' end link,
      (select count(*) from public.post_report r where r.kind = h.kind and r.ref = h.ref) n, (select max(r.at) from public.post_report r where r.kind = h.kind and r.ref = h.ref) last,
      (select jsonb_agg(r.why) from public.post_report r where r.kind = h.kind and r.ref = h.ref and r.why <> '') why
    from post_hide h
      left join fan_posts f on h.kind = 'fan' and f.id = h.ref left join people pe on pe.id = f.person_id left join profiles pf on pf.id = f.user_id
      left join thread_comments c on h.kind = 'talk' and c.id = h.ref left join topics t on t.id = c.topic_id left join profiles pc on pc.id = c.user_id
    where (f.id is not null or c.id is not null) and (p_all or h.status in ('open','hidden')) and (h.status <> 'open' or (not coalesce(f.hidden, false) and not coalesce(c.deleted, false))) order by h.status = 'hidden' desc, last desc nulls last limit 100) z), '[]'::jsonb);
end $f$;

-- show: 되살리고 다시 숨기지 않음. hide: 숨긴 채로 확인 끝
create or replace function public.admin_post_report_set(p_kind text, p_id bigint, p_act text) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := op_check(); st text;
begin
  if p_act not in ('show','hide') then raise exception '잘못된 요청이에요'; end if;
  select status into st from post_hide where kind = p_kind and ref = p_id for update;
  if st is null then raise exception '신고된 글이 아니에요'; end if;
  -- 신고로 숨긴 글만 되살림(글쓴이가 스스로 지운 글은 건드리지 않음)
  if p_act = 'show' and st in ('hidden','confirmed') then perform _post_show(p_kind, p_id, true); end if;
  if p_act = 'hide' and st in ('open','kept') then perform _post_show(p_kind, p_id, false); end if;
  update post_hide set status = case p_act when 'show' then 'kept' else 'confirmed' end, hidden_at = case when p_act = 'hide' then coalesce(hidden_at, now()) end, decided_at = now(), decided_by = u where kind = p_kind and ref = p_id;
end $f$;

revoke all on function public._post_mem(text, bigint), public._post_show(text, bigint, boolean) from public, anon, authenticated;
revoke all on function public.post_report(text, bigint, text), public.admin_post_reports(boolean), public.admin_post_report_set(text, bigint, text) from public, anon;
grant execute on function public.post_report(text, bigint, text), public.admin_post_reports(boolean), public.admin_post_report_set(text, bigint, text) to authenticated;

-- 연기 한줄평에는 욕설 검사가 빠져 있었음
create or replace trigger text_guard before insert or update on public.perf_scores for each row execute function public.text_guard('review');
