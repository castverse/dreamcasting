-- 533 되돌리기
drop trigger if exists role_ch_blurb on public.roles;
drop function if exists public._role_ch_blurb();
create or replace function public.award_news_dedupe() returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.award_news a where a.name = new.name and a.year is not distinct from new.year
      and coalesce(a.work, '') = coalesce(new.work, '') and split_part(a.award, ' ', 1) = split_part(new.award, ' ', 1)) then
    return null;
  end if;
  return new;
end $$;
drop function if exists public._award_key(text);
create or replace function public.link_candidate_person() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.person_id is null and new.pool_id is not null then
    select coalesce(p.merged_into, p.id) into new.person_id from cast_pool cp join people p on p.id = cp.person_id where cp.id = new.pool_id;
  end if;
  if new.person_id is null then new.person_id := resolve_person(new.name); end if;
  return new;
end $$;
-- rate_perf: 첫 확인 줄의 "or exists (select 1 from _arc_soon_v ...)"만 빼면 예전과 같음
