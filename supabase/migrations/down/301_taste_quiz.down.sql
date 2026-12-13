-- 301 되돌리기: 새 함수 4개를 지우고 taste_flags를 255 정의로 돌림. 저장된 quiz 답(user_taste_src src quiz)은 지우지 않고 숨김(301을 다시 적용해도 자동으로 되살아나지 않음, 복원은 백업에서 status를 되돌림)
-- 실행 전 select backup_table('user_taste_src'), backup_table('user_taste'), backup_table('app_config')
update public.user_taste_src set status = 'hidden' where src = 'quiz' and status = 'ok';
update public.user_taste set dirty_at = clock_timestamp() where user_id in (select user_id from public.user_taste_src where src = 'quiz');
drop function if exists public.taste_quiz_save(jsonb);
drop function if exists public.taste_quiz_hide();
drop function if exists public.taste_quiz_deck();
drop function if exists public._taste_ft_axes(bigint[]);
create or replace function public.taste_flags()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  select jsonb_build_object(
    'taste', public._taste_on('user_taste', auth.uid()),
    'import', public._taste_on('taste_import', auth.uid()),
    'admin', coalesce((select p.is_admin from profiles p where p.id = auth.uid()), false))
$function$;
grant execute on function public.taste_flags() to anon, authenticated;
update public.app_config set v = '{"on": false}'::jsonb where k = 'taste_quiz';
