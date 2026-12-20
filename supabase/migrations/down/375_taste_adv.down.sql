-- 375 되돌리기: 뷰를 372의 빈 뷰로, 새 함수 3개와 taste_community 표 제거, cooc_v1 줄은 숨김(삭제 없음), 스위치와 공간 줄 제거
-- 실행 전 select public.backup_table('taste_community') 로 복사해 둘 것(표에 줄이 있을 때)
create or replace view mart.taste_community_pref as
select null::int community, null::bigint role_id, null::bigint candidate_id, null::bigint votes, null::bigint users
where false;
revoke all on mart.taste_community_pref from public, anon, authenticated;
update mart.catalog set note = '예약: 9단계 공동체 계산(실제 유저 1,000명 또는 표 3만 개)이 켜질 때 채움. 지금은 빈 뷰. 통계 동의자만, k 50 이상'
 where name = 'taste_community_pref';

drop function if exists public.taste_community_build();
drop function if exists public.taste_cooc_build();
drop function if exists public.taste_adv_status(boolean);
drop table if exists public.taste_community;

update public.entity_vec set hidden = true where space = 'cooc_v1';
-- model_run이 vec_space를 참조하므로 기록이 남아 있으면 공간 줄은 그대로 두고 비활성만 유지
delete from public.vec_space v where v.space in ('cooc_v1', 'community_v1')
   and not exists (select 1 from public.model_run m where m.space = v.space)
   and not exists (select 1 from public.entity_vec e where e.space = v.space);
delete from public.app_config where k = 'taste_adv';
