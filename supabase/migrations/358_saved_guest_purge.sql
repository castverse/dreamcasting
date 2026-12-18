-- 358 저장 코드 게스트 파기(12/17 David, 개인정보처리방침 "선택 (게스트 기록 저장)" 줄): 구글, 카카오가 붙지 않은 저장 코드 게스트(member_kind saved)가
-- 1년 동안 이용이 없으면(마지막 로그인, 표, 화면 이용, 코드 사용 중 가장 늦은 때) 계정 삭제와 같은 방법으로 파기. cron dc-saved-purge 매일 11:23 UTC
create or replace function public._account_purge(uid uuid) returns void language plpgsql security definer set search_path to 'public', 'auth' as $$
declare prov text; mk text; ca timestamptz;
begin
  select u.raw_app_meta_data->>'provider', u.created_at into prov, ca from auth.users u where u.id = uid;
  if ca is null then return; end if;
  select p.member_kind into mk from profiles p where p.id = uid;
  insert into account_deleted(provider, member_kind, created_at) values (prov, mk, ca);
  update topics set created_by = null where created_by = uid;
  update roles set credit = null where credit = uid;
  update candidates set proposed_by = null where proposed_by = uid;
  update x_polls set user_id = null where user_id = uid;
  update invite_code set owner = null where owner = uid;
  update invite_use set inviter = null where inviter = uid;
  update ux_device set user_id = null where user_id = uid;
  update ux_events set user_id = null where user_id = uid;
  delete from dna_result where user_id = uid;
  delete from device_link where user_id = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public._account_purge(uuid) from public, anon, authenticated;

create or replace function public.saved_guest_purge(lim int default 200) returns int language plpgsql security definer set search_path to 'public', 'auth' as $$
declare r record; n int := 0;
begin
  for r in
    select p.id from profiles p join auth.users u on u.id = p.id
    where p.member_kind = 'saved'
      and not exists (select 1 from auth.identities i where i.user_id = p.id and i.provider in ('google','kakao','apple'))
      and greatest(u.created_at, u.last_sign_in_at,
            (select max(v.created_at) from votes v where v.user_id = p.id),
            (select max(e.created_at) from ux_events e where e.user_id = p.id),
            (select g.used_at from guest_save g where g.user_id = p.id)) < now() - interval '1 year'
    limit lim
  loop
    perform _account_purge(r.id); n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.saved_guest_purge(int) from public, anon, authenticated;
select cron.schedule('dc-saved-purge', '23 11 * * *', $c$select public.saved_guest_purge(200)$c$);
