-- 504 되돌리기: 열린 10편을 다시 승인 대기로. 배역과 후보는 backup.roles_*, backup.candidates_*(12/30)에서
update topics set opens_at='2099-01-01 00:00:00+00',closes_at='2099-01-15 00:00:00+00',auto=auto||'{"status":"pending"}'::jsonb where id in ('aum165213','aum363579','aut67391','aut44821','aum1058424','aut293607','aum969681','aut76331','aut1420','aum976893') and auto->>'by'='ops1230';
