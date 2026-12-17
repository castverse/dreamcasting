-- 12/16 밤 점검: 후보 연결이 이름만 보고 동명이인에게 붙던 문제(궁 신채경의 이수현이 1952년생 홍콩 배우 이수현에게)
-- 1) 새 후보는 추천 풀(cast_pool)에서 왔으면 그 풀의 사람으로 먼저 잇고, 없을 때만 이름으로
create or replace function public.link_candidate_person()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if new.person_id is null and new.pool_id is not null then
    select coalesce(p.merged_into, p.id) into new.person_id from cast_pool cp join people p on p.id = cp.person_id where cp.id = new.pool_id;
  end if;
  if new.person_id is null then new.person_id := resolve_person(new.name); end if;
  return new;
end $function$;
-- 2) 합쳐진 사람(merged_into)에 붙어 있던 후보는 남긴 쪽으로
update candidates c set person_id = p.merged_into from people p where p.id = c.person_id and p.merged_into is not null;
-- 3) 추천 풀은 다른 사람을 가리키는데 이름으로 동명이인에게 붙은 후보(표 없음)는 숨김. 사진과 이름이 이름 기준이라 어느 쪽으로 이어도 헷갈림. 백업 backup.candidates_20261217_072635
update candidates c set in_set = false
 from cast_pool cp join people pp on pp.id = cp.person_id
 where cp.id = c.pool_id and c.person_id is distinct from coalesce(pp.merged_into, pp.id) and c.person_id is not null
   and coalesce(c.in_set, true) and not exists (select 1 from votes v where v.candidate_id = c.id);
