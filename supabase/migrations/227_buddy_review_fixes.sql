-- 12/8 독립 검토 반영(짝꿍 묶음)
-- 1) 익명 계정 프로필은 어떤 길로 만들어도 test_tag 'anon'(데이터 상품, 리그 제외)
create or replace function public.tag_test_profile() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
begin
  if new.test_tag is null and exists (select 1 from auth.users u where u.id = new.id and u.email like '%.test') then new.test_tag := 'qa';
  elsif new.test_tag is null and exists (select 1 from auth.users u where u.id = new.id and u.is_anonymous) then new.test_tag := 'anon'; end if;
  return new;
end $function$;

-- 2) 외부 AI 연결 동의에서 우리 짝꿍(house)은 고를 수 없음
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.agent_authorize'::regproc);
  n := replace(d, 'where id = aid and owner = u and revoked_at is null) then raise exception', 'where id = aid and owner = u and revoked_at is null and provider <> ''house'') then raise exception');
  if n = d then raise exception 'authorize pattern'; end if; execute n;
end $$;

-- 3) 소문 알림: 배역마다 한 번(agent_alerts 기본키 충돌로 함수 전체가 실패하던 것), 문구는 받을 수 있는 것만 약속
create or replace function public.buddy_rumor_alerts() returns integer
language plpgsql security definer set search_path to 'public' as $function$
declare n int := 0; r record; c int;
begin
  for r in
    select distinct on (a.owner, s.role_id) a.owner, a.id aid, a.name an, s.id sid, s.name actor, s.role_id, ro.ch, t.id tid, t.title
    from cast_signal s join roles ro on ro.id = s.role_id join topics t on t.id = ro.topic_id
    join agents a on a.provider = 'house' and a.revoked_at is null and not _ext_agent_on(a.owner)
    where s.stage = 'rumor' and coalesce(s.status,'') <> 'rejected' and s.created_at > now() - interval '6 hours' and s.role_id is not null
      and ro.stage in ('dream','rumor') and role_open(ro.id)
      and not exists(select 1 from votes v where v.role_id = s.role_id and v.user_id = a.owner)
      and (exists(select 1 from fan_follows f join people pe on pe.id = f.person_id where f.user_id = a.owner and cs_norm(pe.name) = cs_norm(s.name))
           or exists(select 1 from votes v join roles r2 on r2.id = v.role_id where v.user_id = a.owner and r2.topic_id = t.id))
      and not exists(select 1 from agent_alerts al where al.agent_id = a.id and al.role_id = s.role_id)
    order by a.owner, s.role_id, s.created_at
  loop
    select count(*) into c from buddy_alerted where owner = r.owner and at > now() - interval '1 day';
    continue when c >= 2;
    insert into buddy_alerted(owner, signal_id) values (r.owner, r.sid) on conflict do nothing;
    insert into notices(user_id, kind, topic_id, body, link)
    values (r.owner, 'buddy', r.tid, r.an || ': ' || r.actor || ' 출연 검토 보도가 났어요. 《' || r.title || '》 ' || coalesce(r.ch,'') || ' 역, 공식 발표 전에 골라 두면 적중 기록이 남아요', '#' || r.tid);
    insert into agent_alerts(agent_id, owner, role_id, signal_id, at) values (r.aid, r.owner, r.role_id, r.sid, now())
    on conflict (agent_id, role_id) do update set signal_id = excluded.signal_id, at = now();
    n := n + 1;
  end loop;
  return n;
end $function$;

-- 4) 비용 상한: 전체 하루 추천 처리 2,000명, 유저별 하루 시도 4회(실패 반복 막기)
create or replace function public.buddy_take(lim integer default 10) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare r jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  if (select count(distinct owner) from buddy_log where kind = 'pick' and at > now() - interval '1 day') >= 2000 then return '[]'::jsonb; end if;
  with t as (select owner from buddy_queue order by at limit least(greatest(coalesce(lim,10),1),50) for update skip locked),
  d as (delete from buddy_queue q using t where q.owner = t.owner returning q.owner)
  select coalesce(jsonb_agg(d.owner) filter (where not _ext_agent_on(d.owner)
           and (select count(*) from buddy_log b where b.owner = d.owner and b.kind in ('pick','parse') and b.at > now() - interval '1 day') < 4), '[]') into r from d;
  return r;
end $function$;
