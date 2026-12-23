do $do$ declare f text := pg_get_functiondef('public._arc_today_calc(date)'::regprocedure);
begin
  f := replace(f, ' not exists (select 1 from arc_img_small m where m.path = _arc_face(u.id)) and', '');
  f := replace(f, ' not exists (select 1 from arc_img_small m where m.path = _arc_face(v.orig_pid)) and', '');
  execute f;
end $do$;
-- 목록 arc_img_small은 남겨 둠
select arc_today_refresh();
