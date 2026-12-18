delete from mart.catalog where name in ('role_exposure', 'guest_cheer_daily');
drop view if exists mart.role_exposure;
drop view if exists mart.guest_cheer_daily;
