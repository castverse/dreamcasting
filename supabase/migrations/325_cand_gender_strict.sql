-- 325: 배역 성별과 다른 배우는 누가 올려도 후보가 될 수 없음(12/14 David: 남자 배역 현진헌에 김태리가 떴음)
-- 253은 유저가 올린 후보를 예외로 두었음. 이제 예외는 공식 발표 배우뿐. 배역 성별이 비어 있으면 원작 배우 성별(role_gender)로 봄
create or replace function public.trg_cand_gender() returns trigger
language plpgsql security definer set search_path to 'public' as $function$
declare rg int; cg int;
begin
  if coalesce(new.in_set, true) = false then return new; end if;
  if coalesce(new.pick_why, '') like '%공식 발표%' then return new; end if;
  rg := role_gender(new.role_id);
  if rg is null or rg not in (1, 2) then return new; end if;
  select coalesce((select p.gender from people p where p.id = new.person_id), (select cp.gender from cast_pool cp where cp.id = new.pool_id)) into cg;
  if cg in (1, 2) and cg <> rg then new.in_set := false; end if;
  return new;
end $function$;

create or replace function public.add_candidate(rid bigint, nm text, pitch text DEFAULT NULL::text, pid bigint DEFAULT NULL::bigint)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare u uuid := me(); n text := btrim(nm); pt text := nullif(left(btrim(coalesce(pitch,'')), 80), ''); cid bigint; st text; today int; p_id bigint := pid; bl boolean; rg int; pg int;
begin
  select stage into st from roles where id = rid;
  if st is null or st not in ('dream','rumor') then raise exception '지금은 후보를 올릴 수 없는 배역이에요'; end if;
  if not role_open(rid) then raise exception '투표가 마감돼 후보를 올릴 수 없어요'; end if;
  if p_id is not null then
    select name, coalesce(blocked,false) into n, bl from people where id = p_id;
    if n is null then raise exception '배우 목록에서 골라 주세요'; end if;
  else
    if char_length(n) < 1 or char_length(n) > 20 then raise exception '이름은 1~20자로 적어 주세요'; end if;
    select id, coalesce(blocked,false) into p_id, bl from people where name = n or n = any(aliases)
      order by (tmdb_id is not null) desc, (name = n) desc, pop desc nulls last limit 1;
    if p_id is null and not exists(select 1 from candidates where role_id = rid and name = n) then
      raise exception '배우 목록에 없는 이름이에요. 비슷한 이름 중에서 골라 주세요'; end if;
    if p_id is not null then select name into n from people where id = p_id; end if;
  end if;
  if bl then raise exception '이 후보는 올릴 수 없어요'; end if;
  rg := role_gender(rid);
  if p_id is not null then select gender into pg from people where id = p_id; end if;
  if rg in (1,2) and pg in (1,2) and rg <> pg then
    raise exception '%', case when rg = 2 then '남자 배역이라 남자 배우만 후보로 올릴 수 있어요' else '여자 배역이라 여자 배우만 후보로 올릴 수 있어요' end; end if;
  select id into cid from candidates where role_id = rid and (person_id = p_id or name = n) order by (person_id = p_id) desc nulls last limit 1;
  if cid is not null then
    update candidates set in_set = true where id = cid;
  else
    select count(*) into today from candidates where proposed_by = u and created_at > now() - interval '1 day';
    if today >= cand_limit((select fame from profiles where id = u)) then raise exception '후보는 하루 %명까지 올릴 수 있어요. 등급이 오르면 더 올릴 수 있어요', cand_limit((select fame from profiles where id = u)); end if;
    insert into candidates(role_id, name, proposed_by, pick, in_set, pitch, person_id) values (rid, n, u, 'user', true, pt, p_id) returning id into cid;
    perform award(u, 20, '후보 제안', 'cand:' || cid);
  end if;
  if u is not null and not exists(select 1 from votes where user_id = u and role_id = rid) then
    insert into votes(user_id, role_id, candidate_id, weight) values (u, rid, cid, 1);
    perform award(u, 5, '배역 투표', 'vote:' || rid);
  end if;
  insert into events(kind, user_id, topic_id, role_id, candidate_id, person_id, meta)
    values ('cand_add', u, (select topic_id from roles where id = rid), rid, cid, p_id, jsonb_build_object('name', n, 'pitch', pt is not null));
  perform snap_tally(rid);
  return cid;
end $function$;

-- 이미 들어간 성별이 다른 후보 숨김(12/14: 내 이름은 김삼순 현진헌 김태리 1건, 표 없음)
update candidates c set in_set = false
 from roles r
 where r.id = c.role_id and c.in_set and role_gender(r.id) in (1,2)
   and coalesce(c.pick_why,'') not like '%공식 발표%'
   and coalesce((select p.gender from people p where p.id = c.person_id), (select cp.gender from cast_pool cp where cp.id = c.pool_id)) in (1,2)
   and coalesce((select p.gender from people p where p.id = c.person_id), (select cp.gender from cast_pool cp where cp.id = c.pool_id)) <> role_gender(r.id);
