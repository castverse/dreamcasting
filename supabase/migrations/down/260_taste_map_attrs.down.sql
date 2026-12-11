-- 260 되돌리기: 스위치를 끄고 함수, 트리거, 뷰를 지움. 표, 이름 지은 인덱스, 시퀀스는 지우지 않고 이름만 바꿔 남김(값과 이력 보존)
-- 다시 적용할 수 있게 이름을 모두 옮기고, 두 번 실행해도 실패하지 않게 이미 옮긴 이름이 있으면 건너뜀
-- 번호를 바꿔 적용했다면 이 파일 이름과 _off_260 접미사도 같은 번호로 바꿈
update app_config set v = '{"on": false}'::jsonb where k = 'taste_map';
drop function if exists public.attr_review(text, text, int, text, text, double precision, text[]);
drop function if exists public.attr_put(text, text, text, double precision, text[], text, text, real);
drop function if exists public._attr_check(public.attr_def, text, double precision, text[]);
drop view if exists public.entity_attr_best;
drop trigger if exists entity_attr_log on public.entity_attr;
drop function if exists public.entity_attr_log_t();
do $$
begin
  if to_regclass('public.entity_attr_attr') is not null and to_regclass('public.entity_attr_attr_off_260') is null then alter index public.entity_attr_attr rename to entity_attr_attr_off_260; end if;
  if to_regclass('public.entity_attr_log_ent') is not null and to_regclass('public.entity_attr_log_ent_off_260') is null then alter index public.entity_attr_log_ent rename to entity_attr_log_ent_off_260; end if;
  if to_regclass('public.attr_def_id_seq') is not null and to_regclass('public.attr_def_id_seq_off_260') is null then alter sequence public.attr_def_id_seq rename to attr_def_id_seq_off_260; end if;
  if to_regclass('public.entity_attr_log_id_seq') is not null and to_regclass('public.entity_attr_log_id_seq_off_260') is null then alter sequence public.entity_attr_log_id_seq rename to entity_attr_log_id_seq_off_260; end if;
  if to_regclass('public.entity_attr_log') is not null and to_regclass('public.entity_attr_log_off_260') is null then alter table public.entity_attr_log rename to entity_attr_log_off_260; end if;
  if to_regclass('public.entity_attr') is not null and to_regclass('public.entity_attr_off_260') is null then alter table public.entity_attr rename to entity_attr_off_260; end if;
  if to_regclass('public.attr_def') is not null and to_regclass('public.attr_def_off_260') is null then alter table public.attr_def rename to attr_def_off_260; end if;
end $$;
