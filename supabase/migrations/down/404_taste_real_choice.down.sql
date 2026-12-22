-- 404 되돌리기: 스위치를 끄면 예전 식 그대로(함수 안에 두 식이 함께 있음). 아래 두 문장은 따로 실행(다시 계산이 실패해도 스위치는 꺼지게)
-- 바꾸기 전 값 그대로가 필요하면 적용 직전 백업 backup.user_taste_* 에서
update app_config set v = '{"on": false}' where k = 'taste_rel';
select public.taste_mark_all(); select public.taste_recompute_dirty(1000);
