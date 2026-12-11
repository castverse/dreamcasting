-- 266 되돌리기: 뷰와 설정 줄 2개를 지움(뷰는 데이터를 갖지 않음. 설정 줄은 이 마이그레이션이 만든 것)
drop view if exists public.taste_events;
delete from public.app_config where k in ('taste_events', 'taste_event_w');
