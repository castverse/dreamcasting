-- 471 되돌리기: 함수를 예전 정의로, 설정 값 세 개를 뺌
update app_config set v = v - 'first' - 'next' - 'devices' where k = 'invite_only';


CREATE OR REPLACE FUNCTION public.invite_gate(c text, sid text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare ic invite_code; n int; s text := left(coalesce(sid, ''), 64); q jsonb := '{}'::jsonb;
begin
  if length(s) < 6 then return jsonb_build_object('ok', false, 'why', 'sid'); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then return jsonb_build_object('ok', false, 'why', 'none'); end if;
  if ic.note = 'QA 입장' then
    if ic.expires_at is not null and ic.expires_at <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
    q := jsonb_build_object('qa', true);
  end if;
  if exists(select 1 from invite_gate_use g where g.code = ic.code and g.sid = s) then
    return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스'), 'again', true) || q;
  end if;
  if ic.expires_at is not null and ic.expires_at <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  select count(*) into n from invite_gate_use g where g.code = ic.code;
  if greatest(n, ic.uses) >= ic.max_uses then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  insert into invite_gate_use(code, sid) values (ic.code, s);
  return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스')) || q;
end $function$;

create or replace function public.invite_check(c text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select jsonb_build_object('ok', greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) < ic.max_uses
      and (ic.expires_at is null or ic.expires_at > now()),
      'by', coalesce(p.nickname, '캐스트버스'))
    from invite_code ic left join profiles p on p.id = ic.owner where ic.code = upper(trim(c))), jsonb_build_object('ok', false))
$$;

create or replace function public.invite_redeem(c text, sid text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
#variable_conflict use_variable
declare u uuid := auth.uid(); ic invite_code; n int; mine boolean;
begin
  if u is null then raise exception '먼저 로그인해 주세요'; end if;
  if exists(select 1 from invite_use where user_id = u) then return jsonb_build_object('ok', true, 'already', true); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then raise exception '없는 초대 코드예요. 코드를 다시 확인해 주세요'; end if;
  if ic.expires_at is not null and ic.expires_at <= now() then raise exception '기간이 지난 초대 코드예요'; end if;
  if ic.owner = u then raise exception '내 초대 코드는 쓸 수 없어요'; end if;
  mine := sid is not null and exists(select 1 from invite_gate_use g where g.code = ic.code and g.sid = left(sid, 64));
  select count(*) into n from invite_gate_use g where g.code = ic.code;
  if ic.uses >= ic.max_uses or (not mine and n >= ic.max_uses) then raise exception '이미 사용된 초대 코드예요'; end if;
  insert into invite_use(user_id, code, inviter) values (u, ic.code, ic.owner);
  update invite_code set uses = uses + 1 where code = ic.code;
  insert into events(kind, user_id, meta) values ('invite_redeem', u, jsonb_build_object('code', ic.code, 'inviter', ic.owner));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.my_invites() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u uuid := me(); k int := coalesce((select (v->>'per_user')::int from app_config where app_config.k = 'invite_only'), 5);
begin
  if not invite_member_ok(u) then return jsonb_build_object('eligible', false, 'codes', '[]'::jsonb, 'friends', '[]'::jsonb); end if;
  if exists (select 1 from invite_use iu join invite_code ic on ic.code = iu.code where iu.user_id = u and ic.note = 'F&F') then k := 10; end if;
  if not exists(select 1 from invite_code where owner = u) then
    insert into invite_code(code, owner, note) select invite_new_code(), u, '회원 기본' from generate_series(1, k);
  end if;
  return jsonb_build_object('eligible', true,
    'codes', (select jsonb_agg(jsonb_build_object('code', ic.code,
        'used', greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) >= ic.max_uses)
      order by greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) >= ic.max_uses, ic.created_at)
      from invite_code ic where ic.owner = u),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('nick', coalesce(p.nickname, '가입 진행 중'), 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id where iu.inviter = u), '[]'::jsonb));
end $$;

create or replace function public.save_member_start(p_ver text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); cur profiles; nick text; i int := 0;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not coalesce((select is_anonymous from auth.users where id = u), false) then raise exception '이미 계정이 있어요'; end if;
  select * into cur from profiles where id = u;
  if cur.id is not null then return jsonb_build_object('nickname', cur.nickname, 'new', false, 'kind', cur.member_kind); end if;
  loop
    i := i + 1;
    nick := '캐스팅 게스트 ' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists(select 1 from profiles where nickname = nick);
    if i > 20 then nick := '캐스팅 게스트 ' || substr(replace(u::text, '-', ''), 1, 6); exit; end if;
  end loop;
  insert into profiles(id, nickname, member_kind, private) values (u, nick, 'saved', true);
  perform set_consent(true, false, false, p_ver);
  insert into events(kind, user_id, meta) values ('save_member_start', u, '{}'::jsonb);
  return jsonb_build_object('nickname', nick, 'new', true, 'kind', 'saved');
end $$;

create or replace function public.invite_admin() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform op_check();
  return jsonb_build_object(
    'only', invite_only(),
    'ops', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'uses', uses, 'max', max_uses, 'note', note, 'exp', expires_at) order by created_at desc) from invite_code where owner is null), '[]'::jsonb),
    'tree', coalesce((select jsonb_agg(jsonb_build_object('who', coalesce(p.nickname, '(계정 만들기 전)'), 'by', coalesce(q.nickname, '운영 코드'), 'code', iu.code, 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id left join profiles q on q.id = iu.inviter), '[]'::jsonb));
end $$;

drop function if exists public.save_member_start(text, text, text);
drop function if exists public._invite_quota(uuid);
drop function if exists public._invite_devices();
