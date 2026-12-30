-- 502 대기 명단 승인과 초대 코드 발급 (12/29 PT David: "waiting list에 신청하면 내가 승인해서 초대 코드 발급하게 하는 기능 다시 추가해줘")
-- 신청(waitlist_join) → 운영툴 승인(waitlist_approve, 코드 하나 발급) → 메일은 운영자가 보냄(waitlist_mark sent)
-- 신청한 기기로 다시 오면 waitlist_mine이 승인된 코드를 돌려줘 메일 없이도 바로 들어옴
-- 기다림 = approved_at, hid_at 모두 null. 메일을 보낸 줄은 하루 뒤 지워지고(이메일 파기) 코드와 사용 기록은 invite_code에 남음
alter table public.waitlist add column if not exists approved_at timestamptz;
alter table public.waitlist add column if not exists code text references public.invite_code(code) on delete set null;
alter table public.waitlist add column if not exists hid_at timestamptz;
-- 어느 글로 왔는지(글 표시/배역 번호, 예: sns-th-13/1276)만 코드에 남김. 신청 줄(이메일, 방문 번호)은 지워지므로 글별 유입은 이 값으로 셈
alter table public.invite_code add column if not exists src text;
create index if not exists waitlist_sid_ix on public.waitlist (sid);

-- 대기 명단으로 들어온 사람이 나눠 줄 수 있는 초대장: wait(기본 0). 승인한 사람만 들어오게 하려는 것
update app_config set v = v || '{"wait":0}'::jsonb where k = 'invite_only' and not v ? 'wait';
create or replace function public._invite_quota(u uuid) returns int
 language plpgsql stable security definer set search_path to 'public' as $f$
declare cfg jsonb; nt text;
begin
  select v into cfg from app_config where k = 'invite_only';
  select ic.note into nt from invite_use iu join invite_code ic on ic.code = iu.code where iu.user_id = u;
  if not found then return coalesce((cfg->>'per_user')::int, 5); end if;
  if nt = '회원 기본' then return coalesce((cfg->>'next')::int, 0); end if;
  if nt = '대기 명단' then return coalesce((cfg->>'wait')::int, 0); end if;
  return coalesce((cfg->>'first')::int, 10);
end $f$;
revoke all on function public._invite_quota(uuid) from public, anon, authenticated;

create or replace function public.waitlist_join(email text, sid text default null, src text default null, agree boolean default false) returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
#variable_conflict use_variable
declare e text := lower(trim(coalesce(email, '')));
begin
  if not agree then return jsonb_build_object('ok', false, 'why', 'agree'); end if;
  if length(e) > 200 or e !~ '^[^@\s<>"'',;:]+@[^@\s<>"'',;:]+\.[^@\s<>"'',;:]+$' then return jsonb_build_object('ok', false, 'why', 'email'); end if;
  if sid is not null and (select count(*) from waitlist w where w.sid = left(sid, 64) and w.created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('ok', false, 'why', 'limit');
  end if;
  begin perform api_quota_hit('waitlist_join', 20, 100);
  exception when others then if sqlerrm = 'rate_limited' then return jsonb_build_object('ok', false, 'why', 'limit'); end if; raise; end;
  -- 이미 있는 이메일이면 그대로 둠(다른 기기가 남의 신청을 가져가지 못하게)
  insert into waitlist as w (email, sid, src) values (e, left(sid, 64), left(src, 40)) on conflict on constraint waitlist_email_key do nothing;
  return jsonb_build_object('ok', true);
end $f$;

-- 신청한 기기에서 다시 열었을 때: none(신청 없음 또는 메일을 보내고 지운 뒤), wait, ok(코드)
create or replace function public.waitlist_mine(p_sid text) returns jsonb
 language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select case when w.approved_at is null then jsonb_build_object('st', 'wait') else jsonb_build_object('st', 'ok', 'code', w.code) end
    from waitlist w left join invite_code ic on ic.code = w.code
    where length(coalesce(p_sid, '')) >= 6 and w.sid = left(p_sid, 64)
      and (w.approved_at is null or (ic.code is not null and (ic.expires_at is null or ic.expires_at > now())))
    order by w.approved_at desc nulls last, w.id limit 1), '{"st":"none"}'::jsonb) $f$;
revoke all on function public.waitlist_mine(text) from public;
grant execute on function public.waitlist_mine(text) to anon, authenticated;

create or replace function public.admin_waitlist() returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $f$
begin
  perform op_check();
  return jsonb_build_object(
    'n', (select count(*) from waitlist where test_tag is null),
    'wait', (select count(*) from waitlist where approved_at is null and hid_at is null and test_tag is null),
    'mail', (select count(*) from waitlist where approved_at is not null and notified_at is null and test_tag is null),
    'made', (select count(*) from invite_code where note = '대기 명단' and (expires_at is null or expires_at > now() or uses > 0)),
    'joined', (select count(*) from invite_code where note = '대기 명단' and uses > 0),
    'rows', coalesce((select jsonb_agg(to_jsonb(x) order by x.k, x.at) from (
      select w.id, w.email, w.src, w.created_at as at, w.approved_at as ok_at, w.notified_at as notified, w.hid_at as hid, w.code, w.test_tag as test,
        coalesce(ic.uses, 0) as uses, exists(select 1 from invite_gate_use g where g.code = w.code) as opened,
        case when w.hid_at is not null then 3 when w.approved_at is null then 1 when w.notified_at is null then 0 else 2 end as k
      from waitlist w left join invite_code ic on ic.code = w.code order by k, w.created_at limit 500) x), '[]'::jsonb));
end $f$;
revoke all on function public.admin_waitlist() from public, anon;
grant execute on function public.admin_waitlist() to authenticated;

-- 승인: 한 사람에 코드 하나(60일). 이미 승인했거나 넘긴 줄은 건너뜀
create or replace function public.waitlist_approve(p_ids bigint[]) returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare r record; c text; sr text; o jsonb := '[]'::jsonb;
begin
  perform op_check();
  for r in select w.id, w.email, w.sid, w.src from waitlist w where w.id = any(p_ids) and w.approved_at is null and w.hid_at is null order by w.created_at limit 50 for update loop
    c := invite_new_code();
    select left(x.meta->>'s', 30) || '/' || coalesce(x.role_id::text, '') into sr from ux_events x where x.sid = r.sid and x.kind = 'share_land' order by x.created_at limit 1;
    if not found then sr := r.src; end if;
    insert into invite_code(code, owner, max_uses, note, expires_at, src) values (c, null, 1, '대기 명단', now() + interval '60 days', sr);
    update waitlist set approved_at = now(), code = c where id = r.id;
    o := o || jsonb_build_object('id', r.id, 'email', r.email, 'code', c);
  end loop;
  return o;
end $f$;
revoke all on function public.waitlist_approve(bigint[]) from public, anon;
grant execute on function public.waitlist_approve(bigint[]) to authenticated;

-- sent 메일 보냄, unsent 되돌리기, hide 넘기기, show 다시 보기, undo 승인 취소(아직 아무도 쓰지 않은 코드만, 코드는 기간을 끝냄)
create or replace function public.waitlist_mark(p_id bigint, p_act text) returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare w waitlist;
begin
  perform op_check();
  select * into w from waitlist where id = p_id for update;
  if w.id is null then raise exception '이미 지워진 신청이에요'; end if;
  if p_act = 'sent' and w.approved_at is not null then update waitlist set notified_at = coalesce(notified_at, now()) where id = p_id;
  elsif p_act = 'unsent' then update waitlist set notified_at = null where id = p_id;
  elsif p_act = 'hide' and w.approved_at is null then update waitlist set hid_at = now() where id = p_id;
  elsif p_act = 'show' then update waitlist set hid_at = null where id = p_id;
  elsif p_act = 'undo' and w.approved_at is not null then
    if exists(select 1 from invite_gate_use where code = w.code) or exists(select 1 from invite_use where code = w.code) then raise exception '이미 들어온 사람이라 되돌릴 수 없어요'; end if;
    update invite_code set expires_at = now() where code = w.code;
    update waitlist set approved_at = null, code = null, notified_at = null where id = p_id;
  else raise exception '지금 할 수 없는 일이에요'; end if;
  return jsonb_build_object('ok', true);
end $f$;
revoke all on function public.waitlist_mark(bigint, text) from public, anon;
grant execute on function public.waitlist_mark(bigint, text) to authenticated;

-- 메일을 보낸 줄은 하루 뒤에 지움(잘못 누른 것을 되돌릴 시간). 신청 1년 뒤는 그대로
create or replace function public.waitlist_purge() returns integer
 language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  delete from waitlist where notified_at < now() - interval '1 day' or created_at < now() - interval '1 year';
  get diagnostics n = row_count;
  return n;
end $f$;

-- 운영 코드 목록에서 대기 명단 코드는 뺌(대기 명단 칸에서 따로 봄)
create or replace function public.invite_admin() returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $f$
begin
  perform op_check();
  return jsonb_build_object(
    'only', invite_only(),
    'ops', coalesce((select jsonb_agg(jsonb_build_object('code', ic.code, 'uses', ic.uses, 'max', ic.max_uses, 'note', ic.note, 'exp', ic.expires_at,
        'dev', (select count(*) from invite_gate_use g where g.code = ic.code)) order by ic.created_at desc, ic.code)
      from invite_code ic where ic.note not in ('회원 기본', '대기 명단') and (ic.expires_at is null or ic.expires_at > now() or ic.uses > 0)), '[]'::jsonb),
    'tree', coalesce((select jsonb_agg(jsonb_build_object('who', coalesce(p.nickname, '(계정 만들기 전)'), 'by', coalesce(q.nickname, case when c.note = '대기 명단' then '대기 명단' else '운영 코드' end), 'code', iu.code, 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id left join profiles q on q.id = iu.inviter left join invite_code c on c.code = iu.code), '[]'::jsonb));
end $f$;
