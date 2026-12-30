-- 마감 시각은 backup.topics_* 에 남은 값으로 되돌림
update app_config set v = '{"ids":[],"until":"2027-01-01T00:00:00Z"}' where k = 'season_hold';
update topics set closes_at = '2026-12-31 15:00:00+00' where id in ('rhh','aum1170608','aum1003596','aut256726','aut119769') and closes_at = '2027-01-31 15:00:00+00';
