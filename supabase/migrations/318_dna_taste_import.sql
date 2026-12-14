-- 318 DNA 분석 결과를 새 계정 취향에 이어 붙이기(12/13 밤 David 승인, C 기술이라 스위치 app_config dna_taste 끈 채 배포)
-- 로그인하면 화면이 sid_claim(기기 기록 잇기) 다음에 한 번 부름. 그 계정의 가장 최근 DNA 분석(dna_result)을 취향 출처 'dna'로 user_taste_src에 넣고 taste_recompute
-- 기존 계정 보호: 판 표가 20개 이상이거나 이미 dna 출처가 있으면 건드리지 않음
alter table public.user_taste_src drop constraint if exists user_taste_src_src_check;
alter table public.user_taste_src add constraint user_taste_src_src_check check (src = any (array['quiz', 'ai_import', 'dna']));
insert into app_config(k, v) values ('dna_taste', '{"on": false}') on conflict (k) do nothing;
create or replace function public.dna_taste_import()
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r dna_result; n int;
begin
  if uid is null then raise exception '로그인이 필요해요'; end if;
  if coalesce((select (v->>'on')::boolean from app_config where k = 'dna_taste'), false) is not true then return jsonb_build_object('off', true); end if;
  if exists (select 1 from user_taste_src where user_id = uid and src = 'dna') then return jsonb_build_object('done', true); end if;
  select count(*) into n from (select 1 from votes where user_id = uid limit 20) z;
  if n >= 20 then return jsonb_build_object('skip', 'existing'); end if;
  select * into r from dna_result where user_id = uid order by id desc limit 1;
  if r.id is null or jsonb_typeof(r.v) <> 'array' or jsonb_array_length(r.v) < 4 then return jsonb_build_object('skip', 'no_dna'); end if;
  insert into user_taste_src(user_id, src, data, status, via, at)
  values (uid, 'dna', jsonb_strip_nulls(jsonb_build_object('wc', (r.v->>0)::real, 'ld', (r.v->>1)::real, 'mp', (r.v->>2)::real, 'ga', (r.v->>3)::real,
    'orig', r.orig, 'star', r.star, 'code', r.code, 'dna_id', r.id)), 'ok', 'dna', now())
  on conflict (user_id, src) do nothing;
  perform taste_recompute(uid);
  return jsonb_build_object('ok', true, 'code', r.code);
end $$;
revoke all on function public.dna_taste_import() from public, anon;
grant execute on function public.dna_taste_import() to authenticated;
