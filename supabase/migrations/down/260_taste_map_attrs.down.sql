-- 260 되돌리기: 스위치를 끄고 함수, 트리거, 뷰를 지움. 표는 지우지 않고 이름만 바꿔 남김(값과 이력 보존)
update app_config set v = '{"on": false}'::jsonb where k = 'taste_map';
drop function if exists public.attr_review(text, text, int, text, text, double precision, text[]);
drop function if exists public.attr_put(text, text, text, double precision, text[], text, text, real);
drop view if exists public.entity_attr_best;
drop trigger if exists entity_attr_log on public.entity_attr;
drop function if exists public.entity_attr_log_t();
alter table if exists public.entity_attr_log rename to entity_attr_log_off_260;
alter table if exists public.entity_attr rename to entity_attr_off_260;
alter table if exists public.attr_def rename to attr_def_off_260;
