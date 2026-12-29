-- 490 되돌리기: 스위치만 끄면 475, 476의 순서로 돌아감(함수는 두어도 됨)
update app_config set v = jsonb_set(v, '{strict}', 'false') where k = 'first_fame';
