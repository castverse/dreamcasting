-- 266 되돌리기: 뷰와 설정 줄 2개를 지움(뷰는 데이터를 갖지 않음. 설정 줄은 이 마이그레이션이 만든 것)
-- 실행 전: select backup_table('app_config'); (줄을 실제로 지우므로). 적용 직전 두 키가 없었음을 확인했어야 함(있었다면 원래 줄까지 지움)
drop view if exists public.taste_events;
delete from public.app_config where k in ('taste_events', 'taste_event_w');
