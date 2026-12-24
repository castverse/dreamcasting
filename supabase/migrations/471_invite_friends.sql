-- 471 지인 테스트 초대제 (12/24 David): 코드 하나에 계정 하나, 첫 코드로 들어온 사람은 10장씩
-- 장수는 app_config invite_only: per_user(초대 없이 있던 회원) 5, first(운영 코드로 들어온 사람) 10, next(회원 초대로 들어온 사람) 0
-- 같은 사람이 카카오톡 안 화면, 사파리, 홈 화면 앱처럼 저장소가 다른 곳에서 열 수 있게 한 자리에 기기 3대까지 입구를 지나고, 계정은 하나만 만들어짐
-- 게스트 계정(save_member_start)도 초대 코드를 씀. 예전에는 코드 없이 만들어지고 누가 초대했는지 남지 않았음
update app_config set v = v || '{"first":10,"next":0,"devices":3}'::jsonb where k = 'invite_only';

create or replace function public._invite_devices() returns int
 language sql stable security definer set search_path to 'public' as $f$
  select greatest(1, coalesce((select (v->>'devices')::int from app_config where k = 'invite_only'), 3)) $f$;
revoke all on function public._invite_devices() from public, anon, authenticated;

-- 이 회원이 받을 초대 장수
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
revoke all on function public._invite_quota(uuid) from public, anon, authenticated;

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
  if ic.uses >= ic.max_uses or n >= ic.max_uses * _invite_devices() then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  insert into invite_gate_use(code, sid) values (ic.code, s);
  return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스')) || q;
end $function$;

CREATE OR REPLACE FUNCTION public.invite_check(c text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select jsonb_build_object('ok', ic.uses < ic.max_uses
      and (ic.expires_at is null or ic.expires_at > now()),
      'by', coalesce(p.nickname, '캐스트버스'))
    from invite_code ic left join profiles p on p.id = ic.owner where ic.code = upper(trim(c))), jsonb_build_object('ok', false))
$function$;

CREATE OR REPLACE FUNCTION public.invite_redeem(c text, sid text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_variable
declare u uuid := auth.uid(); ic invite_code; n int; mine boolean;
begin
  if u is null then raise exception '먼저 로그인해 주세요'; end if;
  if exists(select 1 from invite_use where user_id = u) then return jsonb_build_object('ok', true, 'already', true); end if;
  select * into ic from invite_code where code = upper(trim(c)) for update;
  if ic.code is null then raise exception '없는 초대 코드예요. 코드를 다시 확인해 주세요'; end if;
  if ic.owner = u then raise exception '내 초대 코드는 쓸 수 없어요'; end if;
  mine := sid is not null and exists(select 1 from invite_gate_use g where g.code = ic.code and g.sid = left(sid, 64));
  if not mine and ic.expires_at is not null and ic.expires_at <= now() then raise exception '기간이 지난 초대 코드예요'; end if;
  select count(*) into n from invite_gate_use g where g.code = ic.code;
  if ic.uses >= ic.max_uses or (not mine and n >= ic.max_uses * _invite_devices()) then raise exception '이미 사용된 초대 코드예요'; end if;
  insert into invite_use(user_id, code, inviter) values (u, ic.code, ic.owner);
  update invite_code set uses = uses + 1 where code = ic.code;
  insert into events(kind, user_id, meta) values ('invite_redeem', u, jsonb_build_object('code', ic.code, 'inviter', ic.owner));
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.my_invites()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := me(); k int := _invite_quota(u); h int;
begin
  if not invite_member_ok(u) then return jsonb_build_object('eligible', false, 'can', k, 'codes', '[]'::jsonb, 'friends', '[]'::jsonb); end if;
  perform pg_advisory_xact_lock(hashtext('my_invites'), hashtext(u::text));
  select count(*) into h from invite_code where owner = u and (expires_at is null or expires_at > now());
  if h < k then
    insert into invite_code(code, owner, note) select invite_new_code(), u, '회원 기본' from generate_series(1, k - h);
  end if;
  return jsonb_build_object('eligible', true, 'can', k,
    'codes', coalesce((select jsonb_agg(jsonb_build_object('code', x.code, 'used', x.used) order by x.used, x.created_at, x.code)
      from (select ic.code, ic.created_at, greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) >= ic.max_uses as used
        from invite_code ic where ic.owner = u and (ic.expires_at is null or ic.expires_at > now())) x), '[]'::jsonb),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('nick', coalesce(p.nickname, '가입 진행 중'), 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id where iu.inviter = u), '[]'::jsonb));
end $function$;

-- 게스트 계정: 이 기기가 입구에서 쓴 코드를 계정에 묶음
CREATE OR REPLACE FUNCTION public.save_member_start(p_ver text, p_code text, p_sid text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := auth.uid(); cur profiles; nick text; i int := 0; c text;
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  if not coalesce((select is_anonymous from auth.users where id = u), false) then raise exception '이미 계정이 있어요'; end if;
  select * into cur from profiles where id = u;
  if cur.id is not null then return jsonb_build_object('nickname', cur.nickname, 'new', false, 'kind', cur.member_kind); end if;
  if invite_only() and not exists(select 1 from invite_use where user_id = u) then
    select g.code into c from invite_gate_use g join invite_code ic on ic.code = g.code
      where g.sid = left(p_sid, 64) and ic.uses < ic.max_uses order by g.at desc limit 1;
    if c is null then select ic.code into c from invite_code ic where ic.code = upper(trim(p_code)); end if;
    if c is null then raise exception '초대 코드가 필요해요. 친구에게 받은 초대 코드를 먼저 입력해 주세요'; end if;
    perform invite_redeem(c, p_sid);
  end if;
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
end $function$;
revoke all on function public.save_member_start(text, text, text) from public;
grant execute on function public.save_member_start(text, text, text) to anon, authenticated, service_role;

-- 옛 화면이 부르는 모양. 초대제 기간에는 코드가 없으면 거절됨
CREATE OR REPLACE FUNCTION public.save_member_start(p_ver text)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select public.save_member_start(p_ver, null::text, null::text) $function$;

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
