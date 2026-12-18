-- 되돌리기: 스위치를 끄면 예전과 같음(update app_config set v='{"on":false}' where k='moat_login'). 관문 자체를 빼려면 각 함수 본문의 perform _moat_gate(...) 줄을 지우고 다시 만듦
update app_config set v = '{"on":false}' where k = 'moat_login';
-- 관문을 빼려면 backup.fndefs_20261218의 def를 다시 실행하고 정책은 그 표의 policy:tally_daily 조건으로 다시 만듦
