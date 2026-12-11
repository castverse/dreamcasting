-- 256 되돌리기: 먼저 스위치를 끄고, AI 취향 가져오기 함수를 지우고, agent_authorize를 256 이전 정의(12/10 서버 정의)로 돌림
-- 표는 지우지 않고 이름만 바꿔 남김(taste_import_log -> taste_import_log_off_256). 가져온 취향(user_taste_src)은 255 표라 여기서는 그대로
update app_config set v = '{"on": false}'::jsonb where k = 'taste_import';
drop function if exists public.mcp_taste_card(bigint, jsonb);
drop function if exists public.taste_pending_dismiss();
drop function if exists public.taste_import_hide();
drop function if exists public.taste_import_save(jsonb, text);
drop function if exists public.taste_card_preview(jsonb);
drop function if exists public.taste_import_tick(uuid);
drop function if exists public._taste_tick(uuid, text, int);
drop function if exists public._taste_card_norm(jsonb);
alter table if exists public.taste_import_log rename to taste_import_log_off_256;
alter table if exists public.taste_import_log_off_256 rename constraint taste_import_log_pkey to taste_import_log_off_256_pkey;
alter index if exists public.taste_import_log_u rename to taste_import_log_off_256_u;
alter sequence if exists public.taste_import_log_id_seq rename to taste_import_log_off_256_id_seq;

CREATE OR REPLACE FUNCTION public.agent_authorize(cid text, ruri text, p_scopes text[], challenge text, aid bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare u uuid := me(); c agent_clients; code text; ok text[] := array['read:public','read:me','ai:pick','ai:predict','ai:report','ai:debate','ai:vote','ai:note'];
begin
  if u is null then raise exception '로그인이 필요해요'; end if;
  select * into c from agent_clients where client_id = cid; if c.client_id is null then raise exception '알 수 없는 앱이에요'; end if;
  if not (ruri = any(c.redirect_uris)) then raise exception '돌아갈 주소가 등록된 주소와 달라요'; end if;
  if not exists(select 1 from agents where id = aid and owner = u and revoked_at is null and provider <> 'house') then raise exception '내 에이전트가 아니에요'; end if;
  if coalesce(challenge,'') = '' then raise exception 'PKCE가 필요해요'; end if;
  code := _tok();
  insert into agent_codes(hash, client_id, agent_id, scopes, challenge, redirect_uri, expires_at)
  values (_h(code), cid, aid, coalesce((select array_agg(s) from unnest(p_scopes) s where s = any(ok)), array['read:public','read:me']), challenge, ruri, now() + interval '10 minutes');
  return code;
end $function$;
