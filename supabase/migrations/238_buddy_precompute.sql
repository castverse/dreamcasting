-- 238 이슈 15 2, 3번(12/9 David): 덱에서 보는 배역 카드마다 짝꿍 픽이 미리 준비돼 있게
-- buddy_prefetch: 덱 앞 안 고른 배역 최대 12개, 하루 80추천(예전 8개, 20추천), 다시 깨우기 간격 1분
-- buddy_ctx: 미리 고르기면 한 번에 최대 12배역(예전 6), 덱에서 보낸 배역만(예전엔 남는 자리를 덱 밖 배역으로 채웠음)
-- buddy_take: 하루 시도 상한을 "추천 기록 4건"에서 "실패 6건, 추천 120건"으로(추천 기록은 배역마다 남아 4건이면 하루 4배역에서 막혔음)
create or replace function public.buddy_prefetch(rids bigint[])
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare u uuid := auth.uid(); a agents; R bigint[]; q timestamptz; n int;
begin
  if u is null then return null; end if;
  select * into a from agents where owner = u and provider = 'house' and revoked_at is null;
  if a.id is null or _ext_agent_on(u) then return jsonb_build_object('ok', false); end if;
  select array_agg(x order by o) into R from (
    select x, o from unnest(coalesce(rids, '{}')) with ordinality t(x, o)
    where o <= 12 and exists(select 1 from roles r where r.id = x and r.stage in ('dream','rumor') and role_open(r.id))
      and not exists(select 1 from votes v where v.role_id = x and v.user_id = u)
      and not exists(select 1 from agent_picks p join agents g on g.id = p.agent_id and g.revoked_at is null where p.owner = u and p.role_id = x)
      and not exists(select 1 from agent_decisions d where d.owner = u and d.kind = 'pick' and d.ref_id = x)
      and (select count(*) from candidates c where c.role_id = x and (c.in_set or c.pick = 'seed')) >= 2) z;
  if R is null then return jsonb_build_object('ok', true, 'need', 0); end if;
  select count(*) into n from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day';
  if n >= 80 then return jsonb_build_object('ok', false, 'why', 'daily_cap'); end if;
  insert into buddy_prefer(owner, rids, at) values (u, R, now()) on conflict (owner) do update set rids = excluded.rids, at = now();
  select at into q from buddy_queue where owner = u;
  if q is null or q < now() - interval '1 minute' then
    insert into buddy_queue(owner, at) values (u, now()) on conflict (owner) do update set at = now();
    perform _buddy_wake();
  end if;
  return jsonb_build_object('ok', true, 'need', array_length(R, 1));
end $function$;

create or replace function public.buddy_ctx(p_owner uuid, lim integer default 6)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare a agents; n int; pr bigint[];
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  select * into a from agents where owner = p_owner and provider = 'house' and revoked_at is null;
  if a.id is null then return null; end if;
  select count(*) into n from agent_picks p where p.agent_id = a.id and p.created_at > now() - interval '1 day';
  select rids into pr from buddy_prefer where owner = p_owner and at > now() - interval '1 hour';
  update buddy_prefer set at = 'epoch' where owner = p_owner;
  return jsonb_build_object(
    'agent', jsonb_build_object('id', a.id, 'name', a.name, 'model', coalesce(a.model, (select id from buddy_models where is_default limit 1))),
    'nick', (select nickname from profiles where id = p_owner),
    'left', case when pr is not null then greatest(0, least(12, 80 - n)) else greatest(0, 3 - n) end,
    'prefer', coalesce(to_jsonb(pr), '[]'::jsonb),
    'learn', _buddy_learn(p_owner),
    'taste', jsonb_build_object(
      'tastes', (select tastes from profiles where id = p_owner),
      'fans', (select coalesce(jsonb_agg(pe.name), '[]') from fan_follows f join people pe on pe.id = f.person_id where f.user_id = p_owner),
      'recent', (select coalesce(jsonb_agg(x), '[]') from (select jsonb_build_object('work', t.title, 'role', r.ch, 'pick', c.name) x
                  from votes v join roles r on r.id = v.role_id join topics t on t.id = r.topic_id join candidates c on c.id = v.candidate_id
                  where v.user_id = p_owner order by v.created_at desc limit 12) z)),
    'roles', (select coalesce(jsonb_agg(z.rid order by z.sc desc), '[]') from (
       select r.id rid,
         (case when r.id = any(coalesce(pr, '{}')) then 1000 - coalesce(array_position(pr, r.id), 0) else 0 end)
         + (case when exists(select 1 from candidates c join people pe on cs_norm(pe.name) = cs_norm(c.name) join fan_follows f on f.person_id = pe.id and f.user_id = p_owner where c.role_id = r.id) then 100 else 0 end)
         + (case when r.rumor_at is not null then 30 else 0 end)
         + least((select count(*) from votes v where v.role_id = r.id), 50) sc
       from roles r
       where r.stage in ('dream','rumor') and role_open(r.id)
         and (pr is null or r.id = any(pr))
         and not exists(select 1 from votes v where v.role_id = r.id and v.user_id = p_owner)
         and not exists(select 1 from agent_picks p where p.role_id = r.id and p.agent_id = a.id)
         and not exists(select 1 from agent_decisions d where d.owner = p_owner and d.kind = 'pick' and d.ref_id = r.id and d.decision = 'rejected')
         and (select count(*) from candidates c where c.role_id = r.id and (c.in_set or c.pick = 'seed')) >= 2
       order by sc desc, r.id desc limit least(greatest(coalesce(lim,6),1),14)) z));
end $function$;

create or replace function public.buddy_take(lim integer default 10)
 returns jsonb language plpgsql security definer set search_path to 'public'
as $function$
declare r jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  if (select count(distinct owner) from buddy_log where kind = 'pick' and at > now() - interval '1 day') >= 2000 then return '[]'::jsonb; end if;
  with t as (select owner from buddy_queue order by at limit least(greatest(coalesce(lim,10),1),50) for update skip locked),
  d as (delete from buddy_queue q using t where q.owner = t.owner returning q.owner)
  select coalesce(jsonb_agg(d.owner) filter (where not _ext_agent_on(d.owner)
           and (select count(*) from buddy_log b where b.owner = d.owner and b.kind in ('pick','parse') and not b.ok and b.at > now() - interval '1 day') < 6
           and (select count(*) from buddy_log b where b.owner = d.owner and b.kind = 'pick' and b.at > now() - interval '1 day') < 120), '[]') into r from d;
  return r;
end $function$;

-- buddy_pick_put 저장 상한도 하루 20 → 80(위 buddy_prefetch와 같게). 나머지는 서버 정의 그대로
do $$ declare d text; begin
  d := pg_get_functiondef('public.buddy_pick_put'::regproc);
  d := replace(d, 'if n >= 20 then return jsonb_build_object(''ok'', false, ''why'', ''daily_cap''); end if;', 'if n >= 80 then return jsonb_build_object(''ok'', false, ''why'', ''daily_cap''); end if;');
  execute d;
end $$;
