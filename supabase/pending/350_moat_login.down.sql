-- 되돌리기: 스위치를 끄면 예전과 같음(update app_config set v='{"on":false}' where k='moat_login'). 관문 자체를 빼려면 각 함수 본문의 perform _moat_gate(...) 줄을 지우고 다시 만듦
update app_config set v = '{"on":false}' where k = 'moat_login';
