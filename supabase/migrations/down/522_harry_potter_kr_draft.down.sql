-- 숨기기만 함(행은 남김)
update topics set opens_at='2099-01-01', closes_at='2099-01-15', auto=auto||'{"status":"rejected"}' where id='hpkr';
