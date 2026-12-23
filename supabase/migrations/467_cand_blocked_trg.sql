-- 467: 막은 배우는 어느 길로 들어와도 새 후보로 보이지 않게(466 리뷰에서 찾은 틈: Edge Function prior, ipgen은 막기 표시를 보지 않음)
-- 465의 zz_cand_died와 같은 방식. 넣거나 다시 보이게 할 때만 숨김으로 바꾸고, 공식 발표 배우는 예외
create or replace function public.trg_cand_blocked() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if coalesce(new.in_set, true) and coalesce(new.pick_why, '') not like '%공식 발표%' and _pool_blocked(new.person_id) then new.in_set := false; end if;
  return new;
end $f$;
revoke all on function public.trg_cand_blocked() from public, anon, authenticated;
create or replace trigger zz_cand_blocked before insert or update of in_set, person_id on public.candidates for each row execute function public.trg_cand_blocked();
