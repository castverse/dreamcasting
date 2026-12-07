-- 186 (12/6 David): 원작 배우가 있는 배역은 판 종류와 상관없이 "대체 불가(원작 그대로)" 선택을 줌. 게임, 애니 원작(aug, aua)은 원작이 목소리 출연이라 제외
create or replace function public.role_keepable(rid bigint)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select exists(select 1 from roles r join topics t on t.id = r.topic_id where r.id = rid and r.orig is not null and length(trim(r.orig)) > 0
    and t.cat not in ('aug','aua') and t.id not like 'aug%' and t.id not like 'aua%')
$function$;
