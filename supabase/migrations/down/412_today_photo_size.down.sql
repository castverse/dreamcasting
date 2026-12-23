do $do$ declare f text := pg_get_functiondef('public._arc_today_calc(date)'::regprocedure);
begin
  f := replace(f, ' w0 where not exists (select 1 from arc_img_small m where m.path = w0.poster))', ')');
  f := replace(f, '''ko'',exists(select 1 from arc_poster_ko z where z.path = p.poster),', '');
  execute f;
end $do$;
-- 500px 이상인 사진을 다시 쓰려면 arc_img_small에서 412가 넣은 줄(at이 411보다 늦은 것)을 지움
select arc_today_refresh();
