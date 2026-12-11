-- 264 취향 프로필 스위치 켜기 전 보강 (#32, PR #43 리뷰의 "켜기 전에 고칠 것")
-- 등급 C 기술. 표와 열 변경 없음, 함수 2개 교체와 프로시저 1개 추가. 스위치 user_taste, taste_import는 그대로 꺼짐
-- 번호: PR #58이 263을 쓰므로 264. 적용 직전 git fetch 후 마지막 번호 다음으로 다시 확인
--
-- 1. _taste_tick: 같은 유저, 같은 경로의 동시 요청이 하루 상한을 함께 넘지 않게 트랜잭션 advisory lock으로 줄 세움
-- 2. taste_recompute_dirty_run(lim): 유저마다 커밋하는 프로시저. 예전 함수 taste_recompute_dirty는
--    한 트랜잭션에서 여러 유저 줄을 잡아, 그동안 그 유저들의 표 트리거(dirty_at 찍기)가 기다렸음.
--    cron은 스위치를 켠 뒤 `call public.taste_recompute_dirty_run(200)`으로 등록(이 마이그레이션은 cron을 만들지 않음).
--    procedure는 SECURITY DEFINER나 SET 절이 있으면 COMMIT을 못 하므로 invoker이고 이름은 모두 public.으로 씀.
--    예전 함수는 남겨 둠(손으로 적은 수만 돌릴 때)
-- 3. my_user_taste: 다시 계산이 실패하면 dirty_at을 뒤로 미뤄(1시간 x 2^fail_n, 최대 하루) 그동안은 읽을 때마다 다시 시도하지 않음.
--    단 새 표가 들어오면 표 트리거가 dirty_at을 지금으로 찍으므로 다시 시도함(의도. 비용은 그 유저의 투표 빈도에 묶임)
-- 주의: call은 다른 문장 없이 단독으로 보낼 것(여러 문장을 한 번에 보내면 암묵 트랜잭션이라 COMMIT이 실패). cron 명령도 call 한 문장만

-- 1
create or replace function public._taste_tick(p_uid uuid, p_via text, p_max integer)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if p_uid is null or not exists (select 1 from profiles where id = p_uid) then raise exception '로그인이 필요해요'; end if;
  if not public._taste_on('taste_import', p_uid) then raise exception '아직 준비 중인 기능이에요'; end if;
  -- 같은 유저와 경로는 한 번에 하나씩(트랜잭션이 끝나면 풀림)
  perform pg_advisory_xact_lock(hashtext('taste_tick'), hashtext(p_uid::text || ':' || coalesce(p_via, '')));
  if (select count(*) from taste_import_log where user_id = p_uid and via = p_via and at > now() - interval '1 day') >= p_max then
    raise exception '오늘은 더 할 수 없어요. 내일 다시 해 주세요';
  end if;
  insert into taste_import_log(user_id, via) values (p_uid, p_via);
  return true;
end;
$function$;

-- 2
create or replace procedure public.taste_recompute_dirty_run(lim integer default 200)
 language plpgsql
as $procedure$
declare u uuid; n int := 0; m int := greatest(1, least(coalesce(lim, 200), 1000)); t0 timestamptz := clock_timestamp();
begin
  while n < m loop
    -- 한 번에 한 유저만 고름. 이번 실행이 시작된 뒤 새로 찍힌 표시는 다음 실행으로(같은 유저를 계속 다시 고르지 않게)
    select t.user_id into u from public.user_taste t
      where t.dirty_at is not null and t.dirty_at <= t0
      order by t.dirty_at limit 1
      for update skip locked;
    exit when u is null;
    begin
      perform public.taste_recompute(u);
    exception when others then
      raise warning 'taste_recompute 실패 %: %', u, sqlerrm;
      update public.user_taste set fail_n = fail_n + 1,
        dirty_at = clock_timestamp() + least(interval '1 hour' * power(2, least(fail_n, 5)), interval '1 day')
        where user_id = u;
    end;
    -- taste_recompute가 성공했는데 계산 중 새 표로 dirty_at이 t0 이전 값으로 남는 일은 없음(새 표시는 clock_timestamp라 t0 뒤).
    -- 혹시 같은 줄이 그대로 남으면(계산이 dirty_at을 지우지 못한 경우) 무한 반복을 막으려고 잠깐 뒤로 미룸
    update public.user_taste set dirty_at = clock_timestamp() + interval '10 minutes'
      where user_id = u and dirty_at is not null and dirty_at <= t0;
    n := n + 1;
    commit;
    u := null;
  end loop;
end;
$procedure$;

revoke all on procedure public.taste_recompute_dirty_run(integer) from public, anon, authenticated;

-- 3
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
  -- 실패해서 뒤로 미룬 동안(dirty_at이 미래)은 다시 계산하지 않음
  if t.user_id is null
     or (t.dirty_at is not null and t.dirty_at <= clock_timestamp())
     or (t.dirty_at is null and t.updated_at < now() - interval '1 day') then
    begin
      perform taste_recompute(u);
    exception when others then
      raise warning 'my_user_taste 다시 계산 실패 %: %', u, sqlerrm;
      -- 줄이 아직 없는 유저도 미루기가 걸리게 줄을 만듦(fail_n 1, 1시간 뒤)
      insert into user_taste as x (user_id, dirty_at, fail_n) values (u, clock_timestamp() + interval '1 hour', 1)
      on conflict (user_id) do update set fail_n = x.fail_n + 1,
        dirty_at = clock_timestamp() + least(interval '1 hour' * power(2, least(x.fail_n, 5)), interval '1 day');
    end;
  end if;
  return (select to_jsonb(x) - 'user_id' - 'dirty_at' - 'fail_n' from user_taste x where x.user_id = u)
    || jsonb_build_object('src', coalesce((select jsonb_object_agg(s.src, jsonb_build_object('data', s.data, 'status', s.status, 'via', s.via, 'at', s.at))
         from user_taste_src s where s.user_id = u and s.data is not null), '{}'::jsonb),
       'pending', (select jsonb_build_object('card', s.pending, 'at', s.pending_at, 'agent', (select a.name from agents a where a.id = s.pending_agent))
         from user_taste_src s where s.user_id = u and s.src = 'ai_import' and s.pending_state = 'wait' and s.pending is not null));
end;
$function$;
