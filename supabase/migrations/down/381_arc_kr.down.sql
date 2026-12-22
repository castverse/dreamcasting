-- 되돌리기: krlist가 넣은 작품(grp가 kr_arc 하나뿐인 줄)과 그 출연진만 지움
-- 실제 삭제이므로 David 확인 뒤 실행. 지우기 전에 세 표를 백업
select public.backup_table('ip_work', 'grp @> array[''kr_arc'']');
select public.backup_table('ip_cast', 'key in (select key from ip_work where grp @> array[''kr_arc''])');
select public.backup_table('anime_link', 'key in (select key from ip_work where grp @> array[''kr_arc''])');
begin;
update app_config set v = '{"on":false}' where k = 'arc_kr';
delete from ip_cast c using ip_work w where w.key = c.key and w.grp = array['kr_arc'];
delete from ip_work where grp = array['kr_arc'];
-- 그 뒤 다른 묶음(ipsync)이 함께 쓰는 작품은 남기고 표시만 뗌(출연진은 12명까지만 있음)
update ip_work set grp = array_remove(grp, 'kr_arc') where grp @> array['kr_arc'];
drop function if exists public.arc_kr_put(jsonb, jsonb);
select public.arc_meta_refresh();
commit;
-- 이어서 pool_regions_refresh()를 다시 실행. 리그 비용(fl_reprice_now)을 다시 매겼다면 그때 백업으로 되돌림
