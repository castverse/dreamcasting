-- 284 외국 배우 이름 표기(12/11 David: 크리스 에반스가 한글만 나옴. 영문 먼저 + 한글 병기)
-- 원인: Edge Function orig 결과(tmdb_cache orig:이름, 30일)가 people.region이 kr로 잘못 들어가 있던 때 o:null로 저장됨.
--       12/11 region을 바로잡아도 캐시가 남아 계속 한글만 나옴.
-- 1) 권역(region), 영문 이름(name_en), TMDB 번호가 바뀌면 그 이름의 orig 캐시를 지움(다음 요청 때 다시 계산)
-- 2) 지금 남은 잘못된 캐시를 지움: 외국 권역인데 o가 비었거나, kr인데 o가 붙은 것
-- orig 함수도 같은 날 고침: region이 kr이 아니고 name_en이 있으면 TMDB를 부르지 않고 DB 값으로(중화권은 한자 이름일 때만)
create or replace function _orig_cache_bust() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'UPDATE' and new.region is not distinct from old.region and new.name_en is not distinct from old.name_en
     and new.tmdb_id is not distinct from old.tmdb_id and new.name is not distinct from old.name then return new; end if;
  delete from tmdb_cache where k = 'orig:' || new.name;
  if tg_op = 'UPDATE' and new.name is distinct from old.name then delete from tmdb_cache where k = 'orig:' || old.name; end if;
  return new;
end $$;
revoke all on function _orig_cache_bust() from public, anon, authenticated;
drop trigger if exists people_orig_bust on people;
create trigger people_orig_bust after insert or update of region, name_en, tmdb_id, name on people for each row execute function _orig_cache_bust();

delete from tmdb_cache tc using people p
where tc.k = 'orig:' || p.name and p.name ~ '[가-힣]'
  and ((coalesce(p.region, '') not in ('', 'kr') and (tc.url::jsonb->>'o') is null)
    or (p.region = 'kr' and (tc.url::jsonb->>'o') is not null));
