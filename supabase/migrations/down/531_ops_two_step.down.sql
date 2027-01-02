-- 인증 앱 확인만 잠깐 끄기: insert into app_config(k, v) values ('ops_two_step', '{"on":false}') on conflict (k) do update set v = excluded.v;
create or replace function public.admin_check() returns uuid language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := me();
begin
  if not (select is_admin from profiles where id = u) then raise exception '운영자만 할 수 있어요'; end if;
  return u;
end $$;
do $$ begin
  execute replace(pg_get_functiondef('public.op_check'::regproc), E'  if not _ops_step_ok(u) then raise exception ''인증 앱 확인이 필요해요''; end if;\n', '');
end $$;
-- 실행 권한은 되돌릴 필요 없음(로그인한 운영자는 그대로 씀)
