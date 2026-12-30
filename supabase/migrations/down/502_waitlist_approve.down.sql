-- 502 되돌리기: 함수를 예전 정의로. 표에 더한 칸(approved_at, code, hid_at, invite_code.src)은 기록이라 남김
drop function if exists public.waitlist_mine(text);
drop function if exists public.waitlist_approve(bigint[]);
drop function if exists public.waitlist_mark(bigint, text);
update app_config set v = v - 'wait' where k = 'invite_only';
drop function if exists public.admin_waitlist();
create or replace function public.waitlist_join(email text, sid text default null, src text default null, agree boolean default false) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
#variable_conflict use_variable
declare e text := lower(trim(coalesce(email, '')));
begin
  if not agree then return jsonb_build_object('ok', false, 'why', 'agree'); end if;
  if length(e) > 200 or e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return jsonb_build_object('ok', false, 'why', 'email'); end if;
  if sid is not null and (select count(*) from waitlist w where w.sid = left(sid, 64) and w.created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('ok', false, 'why', 'limit');
  end if;
  insert into waitlist as w (email, sid, src) values (e, left(sid, 64), left(src, 40)) on conflict on constraint waitlist_email_key do nothing;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.admin_waitlist() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  return jsonb_build_object('n', (select count(*) from waitlist),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('email', email, 'src', src, 'at', created_at, 'notified', notified_at) order by created_at desc) from waitlist), '[]'::jsonb));
end $$;
grant execute on function public.admin_waitlist() to authenticated;
create or replace function public._invite_quota(u uuid) returns int
 language plpgsql stable security definer set search_path to 'public' as $f$
declare cfg jsonb; nt text;
begin
  select v into cfg from app_config where k = 'invite_only';
  select ic.note into nt from invite_use iu join invite_code ic on ic.code = iu.code where iu.user_id = u;
  if not found then return coalesce((cfg->>'per_user')::int, 5); end if;
  if nt = '회원 기본' then return coalesce((cfg->>'next')::int, 0); end if;
  return coalesce((cfg->>'first')::int, 10);
end $f$;
create or replace function public.waitlist_purge() returns int
language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  delete from waitlist where notified_at is not null or created_at < now() - interval '1 year';
  get diagnostics n = row_count;
  return n;
end $$;
CREATE OR REPLACE FUNCTION public.invite_admin()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform op_check();
  return jsonb_build_object(
    'only', invite_only(),
    'ops', coalesce((select jsonb_agg(jsonb_build_object('code', ic.code, 'uses', ic.uses, 'max', ic.max_uses, 'note', ic.note, 'exp', ic.expires_at,
        'dev', (select count(*) from invite_gate_use g where g.code = ic.code)) order by ic.created_at desc, ic.code)
      from invite_code ic where ic.note <> '회원 기본' and (ic.expires_at is null or ic.expires_at > now() or ic.uses > 0)), '[]'::jsonb),
    'tree', coalesce((select jsonb_agg(jsonb_build_object('who', coalesce(p.nickname, '(계정 만들기 전)'), 'by', coalesce(q.nickname, '운영 코드'), 'code', iu.code, 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id left join profiles q on q.id = iu.inviter), '[]'::jsonb));
end $function$;
