-- 되돌리기: krlist가 넣은 작품(grp가 kr_arc 하나뿐인 줄)과 그 출연진만 지움. 먼저 배포된 다른 묶음(grp가 둘 이상)은 그대로
-- 실제 삭제이므로 David 확인 뒤, select public.backup_table('ip_work', 'grp = array[''kr_arc'']') 다음에 실행
begin;
update app_config set v = '{"on":false}' where k = 'arc_kr';
delete from ip_cast c using ip_work w where w.key = c.key and w.grp = array['kr_arc'];
delete from ip_work where grp = array['kr_arc'];
select public.arc_meta_refresh();
commit;
