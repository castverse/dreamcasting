-- 473 되돌리기: 지우지 않고 화면에서만 숨김
update topics set opens_at='2099-01-01', auto=auto||'{"status":"hidden"}' where id in ('ahs29','jyb','gss');
