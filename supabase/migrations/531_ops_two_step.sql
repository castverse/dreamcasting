-- 운영 함수: 로그인한 사람만 실행, 인증 앱을 등록한 운영자는 앱 확인까지. 규칙은 docs/rules/2027-01-02-ops-two-step.md
create or replace function public._ops_step_ok(u uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce(auth.jwt()->>'aal', '') = 'aal2'
    or coalesce((select v->'on' = 'false'::jsonb from app_config where k = 'ops_two_step'), false)
    or not exists (select 1 from auth.mfa_factors where user_id = u and status = 'verified') $$;
revoke execute on function public._ops_step_ok(uuid) from public, anon, authenticated;

create or replace function public.admin_check() returns uuid language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := me();
begin
  if not (select is_admin from profiles where id = u) then raise exception '운영자만 할 수 있어요'; end if;
  if not _ops_step_ok(u) then raise exception '인증 앱 확인이 필요해요'; end if;
  return u;
end $$;

do $$ declare d text; a text := E'  return u;'; begin
  d := pg_get_functiondef('public.op_check'::regproc);
  if position('_ops_step_ok' in d) = 0 then
    if position(a in d) = 0 then raise exception 'op_check 모양이 다름'; end if;
    execute replace(d, a, E'  if not _ops_step_ok(u) then raise exception ''인증 앱 확인이 필요해요''; end if;\n  return u;');
  end if;
end $$;

-- 나 탭 "운영" 단추의 숫자만(내용 없음)
create or replace function public.ops_badge() returns int language sql stable security definer set search_path to 'public' as $$
  select case when coalesce((select is_admin from profiles where id = auth.uid()), false) then
    (select count(*)::int from ad_creative c where c.status in ('ai_wait', 'admin_wait') and exists (select 1 from ad_bid b where b.creative_id = c.id and b.status = 'open')) end $$;
revoke execute on function public.ops_badge() from public, anon;
grant execute on function public.ops_badge() to authenticated, service_role;

do $$ declare r record; begin
  for r in select p.oid::regprocedure f from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
      and p.prosrc ~ '\m(admin_check|op_check)\(' and has_function_privilege('anon', p.oid, 'execute') loop
    execute format('revoke execute on function %s from public, anon', r.f);
    execute format('grant execute on function %s to authenticated, service_role', r.f);
  end loop;
  revoke execute on function public.admin_check(), public.op_check() from public, anon;
  grant execute on function public.admin_check(), public.op_check() to authenticated, service_role;
end $$;
