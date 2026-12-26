-- 475, 476 되돌리기: 스위치를 끄면 고친 함수가 모두 예전 순서와 점수로 돎(함수 본문은 그대로 두어도 됨)
update app_config set v = jsonb_set(v, '{on}', 'false') where k = 'first_fame';
