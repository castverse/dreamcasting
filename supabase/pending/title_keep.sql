-- 반영 대기(12/23): Supabase 확인 창에 답이 없어 멈춤. 반영할 때 번호를 정해 migrations로 옮길 것
-- ipsync가 TMDB에서 다시 받을 때, 한글로 바꾼 작품 제목(title_src)을 영어 제목으로 되돌리지 않게
create or replace function _ip_title_keep() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.title !~ '[가-힣]' and old.title ~ '[가-힣]' then new.title := old.title; end if;
  return new;
end $$;
create or replace trigger ip_title_keep before update of title on ip_work for each row execute function _ip_title_keep();
revoke all on function _ip_title_keep() from public, anon, authenticated;
-- 되돌리기: drop trigger ip_title_keep on ip_work; drop function _ip_title_keep();
