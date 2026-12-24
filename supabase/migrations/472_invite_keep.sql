-- 472 첫 배치 초대 코드는 계정이 생긴 뒤에도 계속 입구를 지남 (12/24 David: 웹에서 먼저 써도 홈 화면 아이콘에서 다시 로그인할 수 있게)
-- invite_code.keep = true: 기기 수 제한 없이 입구를 지나고, 계정이 이미 있으면 has true를 돌려줘 화면이 로그인을 먼저 권함
-- 새 계정은 여전히 하나. 단 게스트 코드도 로그인도 없는 임시 게스트 계정은 다른 화면에서 되찾을 수 없으므로 자리를 차지하지 않음(코드 하나에 계정 모두 합쳐 4개까지)
alter table public.invite_code add column if not exists keep boolean not null default false;
update public.invite_code set keep = true where note = 'F&F';

create or replace function public._invite_taken(c text) returns boolean
 language sql stable security definer set search_path to 'public' as $f$
  select case when ic.keep then
      exists(select 1 from invite_use iu where iu.code = ic.code and _acct_saved(iu.user_id))
      or (select count(*) from invite_use iu where iu.code = ic.code) >= 4
    else ic.uses >= ic.max_uses end
  from invite_code ic where ic.code = c $f$;
revoke all on function public._invite_taken(text) from public, anon, authenticated;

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
  if ic.keep then q := q || jsonb_build_object('has', _invite_taken(ic.code)); end if;
  if exists(select 1 from invite_gate_use g where g.code = ic.code and g.sid = s) then
    return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스'), 'again', true) || q;
  end if;
  if ic.expires_at is not null and ic.expires_at <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  select count(*) into n from invite_gate_use g where g.code = ic.code;
  if not ic.keep and (_invite_taken(ic.code) or n >= ic.max_uses * _invite_devices()) then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  if n < 2000 then insert into invite_gate_use(code, sid) values (ic.code, s); end if;
  return jsonb_build_object('ok', true, 'by', coalesce((select nickname from profiles where id = ic.owner), '캐스트버스')) || q;
end $function$;

CREATE OR REPLACE FUNCTION public.invite_check(c text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select jsonb_build_object('ok', not _invite_taken(ic.code)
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
  if _invite_taken(ic.code) or (not ic.keep and not mine and n >= ic.max_uses * _invite_devices()) then raise exception '%', case when ic.keep then '이미 계정이 만들어진 초대 코드예요. 그 계정으로 로그인해 주세요' else '이미 사용된 초대 코드예요' end; end if;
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
      from (select ic.code, ic.created_at, case when ic.keep then _invite_taken(ic.code) else greatest(ic.uses, (select count(*) from invite_gate_use g where g.code = ic.code)) >= ic.max_uses end as used
        from invite_code ic where ic.owner = u and (ic.expires_at is null or ic.expires_at > now())) x), '[]'::jsonb),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('nick', coalesce(p.nickname, '가입 진행 중'), 'at', iu.redeemed_at) order by iu.redeemed_at desc)
      from invite_use iu left join profiles p on p.id = iu.user_id where iu.inviter = u), '[]'::jsonb));
end $function$;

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
      where g.sid = left(p_sid, 64) and not _invite_taken(ic.code) order by g.at desc limit 1;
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
