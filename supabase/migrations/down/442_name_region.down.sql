-- 442 되돌리기(지운 orig 기록은 다시 채워짐)
update people set region = null where tmdb_id = 270182 and region = 'hk';
select arc_meta_refresh();
