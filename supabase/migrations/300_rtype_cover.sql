-- 300 (12/12 David): 16개 배역 유형마다 열린 투표가 하나 이상 있게. 비어 있던 CDPA, CLPA, WDMA, WDPA에 열린 배역을 분류해 넣음(backup.roles_20261213_054523)
update roles r set rtype=v.t, rtype_src='claude-1212' from (values (286,'WDMA'),(513,'WDMA'),(294,'WDPA'),(211,'WDPA'),(280,'CDPA'),(464,'CDPA'),(455,'CLPA'),(469,'CLPA'),(406,'CLMG')) v(id,t) where r.id=v.id and r.rtype is null;
