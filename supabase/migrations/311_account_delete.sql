-- 311 (12/13 David 승인): 계정 삭제(앱과 웹에서 바로, App Store 5.1.1(v), Google Play 계정 삭제 정책)와 게스트 기기 기록 지우기
-- 계정 삭제: 작성자 표시가 필요한 공용 기록(판, 배역, 후보 제안자, 초대 코드)은 작성자를 비우고, 행동 기록(ux_events)은 개인을 알 수 없게 끊고,
-- 나머지 개인 기록은 auth.users 삭제의 연쇄 삭제로 지움. 이미 만들어진 집계 통계(tally_daily, mart)는 개인을 알 수 없는 형태로 남음
create table if not exists public.account_deleted (
  id bigserial primary key, deleted_at timestamptz not null default now(), provider text, member_kind text, created_at timestamptz
);
alter table public.account_deleted enable row level security;

create or replace function public.account_delete(p_confirm text)
returns jsonb language plpgsql security definer set search_path to 'public', 'auth' as $$
declare uid uuid := auth.uid(); prov text; mk text; ca timestamptz;
begin
  if uid is null then raise exception '로그인이 필요해요'; end if;
  if coalesce(p_confirm, '') <> '삭제' then raise exception '확인 글자가 맞지 않아요'; end if;
  select u.raw_app_meta_data->>'provider', u.created_at into prov, ca from auth.users u where u.id = uid;
  select p.member_kind into mk from profiles p where p.id = uid;
  insert into account_deleted(provider, member_kind, created_at) values (prov, mk, ca);  -- 누가인지는 남기지 않음(건수만)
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
  return jsonb_build_object('ok', true);
end $$;

-- 게스트: 이 기기 방문 번호로 남은 기록 지우기(로그인 계정에 이어진 기록은 계정 삭제로)
create or replace function public.guest_forget(p_sid text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare n1 int; n2 int;
begin
  if p_sid is null or char_length(p_sid) not between 8 and 40 then return null; end if;
  delete from dna_result where sid = p_sid and user_id is null; get diagnostics n1 = row_count;
  delete from ux_events where sid = p_sid and user_id is null; get diagnostics n2 = row_count;
  delete from device_link where sid = p_sid and user_id is null;
  return jsonb_build_object('dna', n1, 'events', n2);
end $$;

revoke all on function public.account_delete(text) from public, anon;
grant execute on function public.account_delete(text) to authenticated;
revoke all on function public.guest_forget(text) from public;
grant execute on function public.guest_forget(text) to anon, authenticated;
