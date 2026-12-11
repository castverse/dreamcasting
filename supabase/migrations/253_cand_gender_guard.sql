-- 주의(12/10 밤 확인): 이 파일은 서버에 적용되지 않았음(trg_cand_gender, z_cand_gender 없음). 적용 전 결정 필요(C 기술: drop trigger와 대량 update, 적용 직전 backup_table('candidates'))
-- 253 (12/10, 이슈 #5 선택지 1): 배역 성별과 다른 후보는 판에 올리지 않음
-- recommend는 이미 성별 일치 후보만 고름. 그 밖의 자동 경로(시드, 짝꿍 새 후보, 실사화 이력 등)로 들어오는 후보도 막음
-- 유저가 직접 올린 후보(proposed_by 있음)와 실제 발표 배우(pick seed, kind actor + 공식 발표)는 건드리지 않음
-- 이미 판에 있는 후보: 표가 없으면 in_set false(숨김, 지우지 않음), 표가 있으면 유지
create or replace function public.trg_cand_gender()
returns trigger language plpgsql security definer set search_path = public as $$
declare rg int; cg int;
begin
  if new.proposed_by is not null or coalesce(new.in_set, true) = false then return new; end if;
  if coalesce(new.pick_why, '') like '%공식 발표%' then return new; end if;
  select gender into rg from roles where id = new.role_id;
  if rg not in (1, 2) then return new; end if;
  select coalesce((select p.gender from people p where p.id = new.person_id), (select cp.gender from cast_pool cp where cp.id = new.pool_id)) into cg;
  if cg in (1, 2) and cg <> rg then new.in_set := false; end if;
  return new;
end $$;

drop trigger if exists z_cand_gender on public.candidates;
create trigger z_cand_gender before insert on public.candidates
  for each row execute function public.trg_cand_gender();

-- 한 번 정리: 표 없는 성별 불일치 후보 숨김
update public.candidates c set in_set = false
from public.roles r
where r.id = c.role_id and c.in_set and r.gender in (1, 2)
  and coalesce(c.pick_why, '') not like '%공식 발표%'
  and coalesce((select p.gender from people p where p.id = c.person_id), (select cp.gender from cast_pool cp where cp.id = c.pool_id)) in (1, 2)
  and coalesce((select p.gender from people p where p.id = c.person_id), (select cp.gender from cast_pool cp where cp.id = c.pool_id)) <> r.gender
  and not exists (select 1 from votes v where v.candidate_id = c.id);
