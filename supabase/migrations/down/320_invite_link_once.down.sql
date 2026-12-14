-- 320 되돌리기: 입구 기기 묶기, 정회원 제한, 대기 명단을 걷고 옛 invite_check, invite_redeem(c), my_invites로
drop function if exists public.invite_gate(text, text);
drop function if exists public.invite_redeem(text, text);
create or replace function public.invite_redeem(c text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); ic invite_code;
begin
  if u is null then raise exception '먼저 로그인해 주세요'; end if;
  if exists(select 1 from invite_use where user_id = u) then return jsonb_build_object('ok', true, 'already', true); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then raise exception '없는 초대 코드예요. 코드를 다시 확인해 주세요'; end if;
  if ic.expires_at is not null and ic.expires_at <= now() then raise exception '기간이 지난 초대 코드예요'; end if;
  if ic.uses >= ic.max_uses then raise exception '이미 사용된 초대 코드예요'; end if;
  if ic.owner = u then raise exception '내 초대 코드는 쓸 수 없어요'; end if;
  insert into invite_use(user_id, code, inviter) values (u, ic.code, ic.owner);
  update invite_code set uses = uses + 1 where code = ic.code;
  insert into events(kind, user_id, meta) values ('invite_redeem', u, jsonb_build_object('code', ic.code, 'inviter', ic.owner));
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.invite_redeem(text) to authenticated;
create or replace function public.invite_check(c text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select jsonb_build_object('ok', ic.uses < ic.max_uses and (ic.expires_at is null or ic.expires_at > now()),
      'by', coalesce(p.nickname, '캐스트버스'))
    from invite_code ic left join profiles p on p.id = ic.owner where ic.code = upper(trim(c))), jsonb_build_object('ok', false))
$$;
create or replace function public.my_invites() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); k int := coalesce((select (v->>'per_user')::int from app_config where app_config.k = 'invite_only'), 5);
begin
  if exists (select 1 from invite_use iu join invite_code ic on ic.code = iu.code where iu.user_id = u and ic.note = 'F&F') then k := 10; end if;
  if not exists(select 1 from invite_code where owner = u) then
    insert into invite_code(code, owner, note) select invite_new_code(), u, '회원 기본' from generate_series(1, k);
  end if;
  return jsonb_build_object(
    'codes', (select jsonb_agg(jsonb_build_object('code', ic.code, 'used', ic.uses >= ic.max_uses) order by ic.uses >= ic.max_uses, ic.created_at) from invite_code ic where ic.owner = u),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('nick', coalesce(p.nickname, '가입 진행 중'), 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id where iu.inviter = u), '[]'::jsonb));
end $$;
drop function if exists public.invite_member_ok(uuid);
drop function if exists public.waitlist_join(text, text, text, boolean);
drop function if exists public.admin_waitlist();
-- 대기 명단 표와 입구 기록 표는 개인정보가 있을 수 있어 지우기 전에 확인할 것
-- drop table public.waitlist; drop table public.invite_gate_use;
