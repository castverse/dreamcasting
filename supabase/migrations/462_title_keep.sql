-- 12/23 David: ip_work의 한글 제목을 ipsync가 영어로 되돌리지 않게
create or replace function _ip_title_keep() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.title !~ '[가-힣]' and old.title ~ '[가-힣]' then new.title := old.title; end if;
  return new;
end $$;
create or replace trigger ip_title_keep before update of title on ip_work for each row execute function _ip_title_keep();
revoke all on function _ip_title_keep() from public, anon, authenticated;
