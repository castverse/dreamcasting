-- 프로필 공개 고르기 (David 12/23 결정: 게스트가 구글이나 카카오로 로그인하면 한 번 묻고, 나 탭에서 언제든 바꿈)
-- 게스트는 지금처럼 비공개가 기본. vis_at은 스스로 고른 시각(비어 있으면 아직 묻지 않음)
-- 공개는 구글, 카카오, 애플을 이은 계정만. 비공개로 바꾸기는 로그인한 누구나
-- 되돌리기: down/421_profile_visibility.down.sql
alter table public.profiles add column if not exists vis_at timestamptz;
create or replace function public.profile_vis_set(p_public boolean) returns jsonb
 language plpgsql security definer set search_path to 'public' as $f$
declare u uuid := auth.uid(); r profiles;
begin
  if u is null then raise exception 'login_required'; end if;
  if p_public is null then raise exception '공개할지 골라 주세요'; end if;
  if p_public and (coalesce((select is_anonymous from auth.users where id = u), true)
      or not exists (select 1 from auth.identities i where i.user_id = u and i.provider in ('google', 'kakao', 'apple'))) then
    raise exception '구글이나 카카오로 로그인한 회원만 공개할 수 있어요'; end if;
  update profiles set private = not p_public, vis_at = now() where id = u returning * into r;
  if r.id is null then raise exception 'login_required'; end if;
  return jsonb_build_object('private', r.private, 'vis_at', r.vis_at);
end $f$;
revoke all on function public.profile_vis_set(boolean) from public, anon;
grant execute on function public.profile_vis_set(boolean) to authenticated;
