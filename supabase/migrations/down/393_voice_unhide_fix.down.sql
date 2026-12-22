-- 393 되돌리기: 389의 정의로. 389도 함께 되돌릴 때는 389 down을 먼저 실행(고친 voice_unhide로 풀어야 blocked가 남지 않음)하고 이 파일은 실행하지 않음

create or replace function public.voice_unhide(p_tmdb bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare s voice_stat; r jsonb;
begin
  update voice_stat set st = 'ok', at = now() where tmdb_id = p_tmdb returning * into s;
  if not found then return jsonb_build_object('ok', false); end if;
  select jsonb_agg(adult_unhide(p.id)) into r from people p join person_screen x on x.person_id = p.id and x.why = 'voice' and x.status = 'hidden' where p.tmdb_id = p_tmdb;
  if s.prev is not null then
    update cast_pool set blocked = false where id = (s.prev->>'pool')::bigint;
    update candidates set in_set = true where id in (select x::bigint from jsonb_array_elements_text(s.prev->'cands') x);
  end if;
  return jsonb_build_object('ok', true, 'people', r);
end $function$;

create or replace function public.trg_cand_screen() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare pp bigint; kn jsonb; pt bigint;
begin
  if not coalesce(new.in_set, true) or coalesce(new.pick_why, '') like '%공식 발표%' then return new; end if;
  if new.pool_id is not null then select cp.person_id, cp.known, cp.tmdb_id into pp, kn, pt from cast_pool cp where cp.id = new.pool_id; end if;
  if exists(select 1 from person_screen s where s.status = 'hidden' and s.person_id in (new.person_id, pp)) then new.in_set := false; return new; end if;
  if pt is not null and exists(select 1 from voice_stat s where s.tmdb_id = pt and s.st = 'voice') then new.in_set := false; return new; end if;
  if tg_op = 'INSERT' and jsonb_typeof(kn) = 'array'
     and coalesce((select v->'on' = 'true'::jsonb from app_config where k = 'adult_screen'), false)
     and (select count(*) from jsonb_array_elements(kn) x where x->>'t' ~* _adult_rx()) >= 2
     and not exists(select 1 from person_screen s where s.status = 'ok' and s.person_id in (new.person_id, pp)) then new.in_set := false; end if;
  return new;
end $function$;
