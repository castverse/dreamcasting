-- 309 (12/13 David): 첫 분석(캐스팅 DNA) 결과를 서버에 남기고, 같은 기기의 방문 기록(sid)을 로그인한 계정에 잇기.
-- 추적 수단은 우리 사이트가 기기에 저장한 방문 번호(localStorage dcSid)와 로그인 계정뿐. IP, 기기 지문, 기기 고유번호는 저장하지 않음.
create table if not exists public.device_link (
  sid text primary key,
  user_id uuid,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  linked_at timestamptz,
  via text
);
create index if not exists device_link_user_idx on public.device_link(user_id);
alter table public.device_link enable row level security;

create table if not exists public.dna_result (
  id bigserial primary key,
  sid text not null,
  user_id uuid,
  code text,
  v jsonb,
  orig real,
  star real,
  picks jsonb,
  team jsonb,
  fit text,
  created_at timestamptz not null default now()
);
create index if not exists dna_result_sid_idx on public.dna_result(sid);
create index if not exists dna_result_user_idx on public.dna_result(user_id);
alter table public.dna_result enable row level security;

-- 분석 결과 저장(비로그인 가능). 기기마다 하루 20번까지
create or replace function public.dna_save(p_sid text, p_res jsonb)
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare n int; rid bigint;
begin
  if p_sid is null or char_length(p_sid) not between 8 and 40 or jsonb_typeof(p_res) <> 'object' or length(p_res::text) > 4000 then return null; end if;
  select count(*) into n from dna_result where sid = p_sid and created_at > now() - interval '1 day';
  if n >= 20 then return null; end if;
  insert into device_link(sid, user_id, linked_at, via) values (p_sid, auth.uid(), case when auth.uid() is not null then now() end, case when auth.uid() is not null then 'dna' end)
    on conflict (sid) do update set last_at = now(), user_id = coalesce(device_link.user_id, excluded.user_id), linked_at = coalesce(device_link.linked_at, excluded.linked_at);
  insert into dna_result(sid, user_id, code, v, orig, star, picks, team)
  values (p_sid, auth.uid(), left(p_res->>'code', 4), case when jsonb_typeof(p_res->'v') = 'array' then p_res->'v' end,
    nullif(p_res->>'orig', '')::real, nullif(p_res->>'star', '')::real,
    case when jsonb_typeof(p_res->'picks') = 'object' then p_res->'picks' end, case when jsonb_typeof(p_res->'team') = 'array' then p_res->'team' end)
  returning id into rid;
  return rid;
end $$;

-- "얼마나 맞았나요" 답을 가장 최근 결과에
create or replace function public.dna_fit(p_sid text, p_fit text)
returns void language sql security definer set search_path to 'public' as $$
  update dna_result set fit = p_fit
  where id = (select id from dna_result where sid = p_sid and created_at > now() - interval '1 day' order by id desc limit 1)
    and p_fit in ('no', 'bit', 'much', 'all');
$$;

-- 로그인한 뒤 이 기기의 방문 기록을 내 계정에 잇기(구글, 카카오, AI 회원, 익명 모두). 이미 다른 계정에 이어진 기기는 건드리지 않음
create or replace function public.sid_claim(p_sid text, p_via text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare uid uuid := auth.uid(); owner uuid; nu int := 0; nd int := 0;
begin
  if uid is null or p_sid is null or char_length(p_sid) not between 8 and 40 then return null; end if;
  select user_id into owner from device_link where sid = p_sid;
  if owner is not null and owner <> uid then
    update device_link set last_at = now() where sid = p_sid;
    return jsonb_build_object('linked', false, 'reason', 'other_account');
  end if;
  insert into device_link(sid, user_id, linked_at, via) values (p_sid, uid, now(), left(p_via, 20))
    on conflict (sid) do update set user_id = uid, last_at = now(), linked_at = coalesce(device_link.linked_at, now()), via = coalesce(device_link.via, left(p_via, 20));
  update ux_events set user_id = uid where sid = p_sid and user_id is null and created_at > now() - interval '90 days';
  get diagnostics nu = row_count;
  update dna_result set user_id = uid where sid = p_sid and user_id is null;
  get diagnostics nd = row_count;
  return jsonb_build_object('linked', true, 'events', nu, 'dna', nd);
end $$;

revoke all on function public.dna_save(text, jsonb) from public;
revoke all on function public.dna_fit(text, text) from public;
revoke all on function public.sid_claim(text, text) from public, anon;
grant execute on function public.dna_save(text, jsonb) to anon, authenticated;
grant execute on function public.dna_fit(text, text) to anon, authenticated;
grant execute on function public.sid_claim(text, text) to authenticated;
