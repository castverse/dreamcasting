-- 264 되돌리기: 프로시저를 지우고 _taste_tick, my_user_taste를 264 전 서버 정의(12/11 07시 UTC 읽음)로 되돌림
-- 먼저: taste_recompute_dirty_run을 부르는 cron을 등록했다면 cron.unschedule로 먼저 끄고 실행(안 그러면 cron이 매번 실패해 서버 점검 알림이 감)
drop procedure if exists public.taste_recompute_dirty_run(integer);

create or replace function public._taste_tick(p_uid uuid, p_via text, p_max integer)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if p_uid is null or not exists (select 1 from profiles where id = p_uid) then raise exception '로그인이 필요해요'; end if;
  if not public._taste_on('taste_import', p_uid) then raise exception '아직 준비 중인 기능이에요'; end if;
  if (select count(*) from taste_import_log where user_id = p_uid and via = p_via and at > now() - interval '1 day') >= p_max then
    raise exception '오늘은 더 할 수 없어요. 내일 다시 해 주세요';
  end if;
  insert into taste_import_log(user_id, via) values (p_uid, p_via);
  return true;
end;
$function$;

create or replace function public.my_user_taste()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare u uuid := me(); t user_taste;
begin
  if not (public._taste_on('user_taste', u) or public._taste_on('taste_import', u)) then return null; end if;
  select * into t from user_taste where user_id = u;
  if t.user_id is null or (t.dirty_at is not null and t.dirty_at <= clock_timestamp()) or t.updated_at < now() - interval '1 day' then
    begin
      perform taste_recompute(u);
    exception when others then
      raise warning 'my_user_taste 다시 계산 실패 %: %', u, sqlerrm;
      update user_taste set fail_n = fail_n + 1 where user_id = u;
    end;
  end if;
  return (select to_jsonb(x) - 'user_id' - 'dirty_at' - 'fail_n' from user_taste x where x.user_id = u)
    || jsonb_build_object('src', coalesce((select jsonb_object_agg(s.src, jsonb_build_object('data', s.data, 'status', s.status, 'via', s.via, 'at', s.at))
         from user_taste_src s where s.user_id = u and s.data is not null), '{}'::jsonb),
       'pending', (select jsonb_build_object('card', s.pending, 'at', s.pending_at, 'agent', (select a.name from agents a where a.id = s.pending_agent))
         from user_taste_src s where s.user_id = u and s.src = 'ai_import' and s.pending_state = 'wait' and s.pending is not null));
end;
$function$;
