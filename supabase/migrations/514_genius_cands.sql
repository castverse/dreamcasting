-- 514 《지니어스: 아인슈타인》(aubt70128) 후보 초안. 판은 숨은 채이고 2027-01-01에 승인 대기로 넘어감. 공개는 David 승인
select public.backup_table('candidates', 'role_id in (93,94,95)');
do $do$
declare n int;
begin
  create temp table _w(rid bigint, nm text, why text) on commit drop;
  insert into _w values
   (93,'안야 테일러조이','《퀸스 갬빗》 베스 하먼 역'),
   (93,'제시 버클리','《체르노빌》 류드밀라 이그나텐코 역'),
   (93,'시얼샤 로넌','《작은 아씨들》 조 마치 역'),
   (93,'플로렌스 퓨','《오펜하이머》 진 태틀록 역'),
   (93,'엘 패닝','《더 그레이트》 예카테리나 역'),
   (94,'조쉬 오코너','《더 크라운》 찰스 왕세자 역'),
   (94,'로건 러먼','《월플라워》 찰리 역'),
   (94,'니콜라스 홀트','《커런트 워》 니콜라 테슬라 역'),
   (94,'해리 로이드','《사랑에 대한 모든 것》 브라이언 역'),
   (94,'제시 플레먼스','《파워 오브 도그》 조지 버뱅크 역'),
   (94,'다니엘 래드클리프','《킬 유어 달링》 앨런 긴즈버그 역'),
   (95,'케이트 윈슬렛','《스티브 잡스》 조안나 호프만 역'),
   (95,'레이첼 와이즈','《나는 부정한다》 데보라 립스타트 역'),
   (95,'제시카 차스테인','《헬프》 실리아 풋 역'),
   (95,'레베카 홀','《프레스티지》 사라 보든 역'),
   (95,'클레어 포이','《퍼스트맨》 재닛 암스트롱 역');
  update candidates c set in_set = true, pick = 'classic', pick_why = w.why from _w w where c.role_id = w.rid and c.name = w.nm;
  insert into candidates(role_id, name, person_id, pool_id, pick, pick_why, in_set)
   select w.rid, w.nm, p.person_id, p.id, 'classic', w.why, true from _w w join cast_pool p on p.name = w.nm and p.kind = 'actor'
   where not exists (select 1 from candidates c where c.role_id = w.rid and c.name = w.nm);
  select count(*) into n from candidates where role_id in (93,94,95) and in_set;
  if n <> 16 then raise exception '후보 수가 다름: %', n; end if;
end $do$;
