-- 375 되돌리기: 켜 둔 cron 정리, 공동체 표 백업, 뷰를 372의 빈 뷰로, 새 함수 3개와 taste_community 표 제거,
-- cooc_v1 줄은 숨김(삭제 없음, n_support 0으로 다시 적용 때 갱신되게), 스위치와 공간 줄 제거
do $d$
declare has_rows boolean;
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'dc-taste-adv';
  end if;
  if to_regclass('public.taste_community') is not null then
    execute 'select exists (select 1 from public.taste_community)' into has_rows;
    if has_rows then perform public.backup_table('taste_community'); end if;
  end if;
end $d$;

-- 375가 열(votes_w)을 늘렸으므로 replace 대신 지우고 다시 만듦
drop view if exists mart.taste_community_pref;
create view mart.taste_community_pref as
select null::int community, null::bigint role_id, null::bigint candidate_id, null::bigint votes, null::bigint users
where false;
revoke all on mart.taste_community_pref from public, anon, authenticated;
update mart.catalog set measures = '표, 참여 인원', note = '예약: 9단계 공동체 계산(실제 유저 1,000명 또는 표 3만 개)이 켜질 때 채움. 지금은 빈 뷰. 통계 동의자만, k 50 이상'
 where name = 'taste_community_pref';

drop function if exists public.taste_community_build();
drop function if exists public.taste_cooc_build();
drop function if exists public.taste_adv_status(boolean);
drop table if exists public.taste_community;

-- 사람이 이미 숨긴 줄은 n_support를 두어 다시 적용해도 숨김이 풀리지 않게
update public.entity_vec set hidden = true, n_support = 0 where space = 'cooc_v1' and not hidden;
-- model_run이 vec_space를 참조하므로 기록이 남아 있으면 공간 줄은 그대로 두고 비활성만 유지
delete from public.vec_space v where v.space in ('cooc_v1', 'community_v1')
   and not exists (select 1 from public.model_run m where m.space = v.space)
   and not exists (select 1 from public.entity_vec e where e.space = v.space);
delete from public.app_config where k = 'taste_adv';
