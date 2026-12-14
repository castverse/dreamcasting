-- 324: 캐스팅 DNA 분석 결과를 계정 취향으로 최대한 옮김(12/14 David).
-- 1) 표가 20개 넘는 기존 계정도 DNA 결과를 취향 출처로 넣음(처음 입력 무게는 taste_recompute 규칙대로라 표 신호가 계속 앞섬)
-- 2) dna_taste 스위치를 켜고, 이미 계정에 이어진 DNA 결과를 한 번에 옮김
-- 3) AI 취향 가져오기(taste_import, Gemini 위탁)는 개인정보처리방침 2027-01-07판 시행일에 자동으로 켬
--    (12/8 공지한 판에 위탁 목적과 항목이 들어 있음. 지금 시행 중인 12/7판에는 없음)

create or replace function public._dna_taste_import_for(uid uuid) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare r dna_result;
begin
  if coalesce((select (v->>'on')::boolean from app_config where k = 'dna_taste'), false) is not true then return jsonb_build_object('off', true); end if;
  if exists (select 1 from user_taste_src where user_id = uid and src = 'dna') then return jsonb_build_object('done', true); end if;
  select * into r from dna_result where user_id = uid order by id desc limit 1;
  if r.id is null or jsonb_typeof(r.v) <> 'array' or jsonb_array_length(r.v) < 4 then return jsonb_build_object('skip', 'no_dna'); end if;
  insert into user_taste_src(user_id, src, data, status, via, at)
  values (uid, 'dna', jsonb_strip_nulls(jsonb_build_object('wc', (r.v->>0)::real, 'ld', (r.v->>1)::real, 'mp', (r.v->>2)::real, 'ga', (r.v->>3)::real,
    'orig', r.orig, 'star', r.star, 'code', r.code, 'dna_id', r.id)), 'ok', 'dna', now())
  on conflict (user_id, src) do nothing;
  perform taste_recompute(uid);
  return jsonb_build_object('ok', true, 'code', r.code);
end $function$;
revoke all on function public._dna_taste_import_for(uuid) from public, anon, authenticated;

create or replace function public.dna_taste_import() returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception '로그인이 필요해요'; end if;
  return _dna_taste_import_for(uid);
end $function$;

update app_config set v = '{"on":true}' where k = 'dna_taste';

do $$ declare u uuid; begin
  for u in select distinct user_id from dna_result where user_id is not null loop
    perform _dna_taste_import_for(u);
  end loop;
end $$;

-- 2027-01-07 00:05 KST = 2027-01-06 15:05 UTC 에 한 번 켜고 스스로 지움
select cron.schedule('dc-taste-import-on', '5 15 6 1 *',
  $c$update app_config set v='{"on":true}' where k='taste_import'; select cron.unschedule('dc-taste-import-on');$c$);

-- 기기 정보 저장(device_meta)도 개인정보처리방침 2027-01-14판 시행일(00:05 KST)에 자동으로 켬
select cron.schedule('dc-device-meta-on', '5 15 13 1 *',
  $c$update app_config set v='{"on":true}' where k='device_meta'; select cron.unschedule('dc-device-meta-on');$c$);
