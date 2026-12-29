-- 483 되돌리기: 판을 다시 닫음(지우지 않음)
update topics set closed_at=now(), settled_at=now(), closes_at=now(), tags=array_remove(tags,'배우 미정'), auto=auto-'uncast' where id='prt343155';
