-- 522 한국판 《해리 포터와 마법사의 돌》 초안(12/30 PT David이 "한국판 해리 포터"를 고름). 승인 대기로만 넣음, 공개는 David 승인
-- 원작은 2001년 영화. 제목을 그냥 "해리 포터"로 두지 않음: 새 드라마의 캐스팅 보도(cs_match)가 이 판에 붙어 투표가 닫히지 않게
-- 어른 배역 넷만(아역 뺌). 원작 배우 네 분은 모두 별세. 후보 이유는 했던 배역으로만 적고 외모나 인종은 적지 않음
do $do$
declare n int;
begin
  -- 로비 콜트레인이 people에 없어 원작 표시가 고인 예우로 나오지 않던 것을 채움(별세일 2022-10-14, 국내 보도로 확인)
  insert into people(tmdb_id,name,name_en,region,gender,died)
   select 1923,'로비 콜트레인','Robbie Coltrane','intl',2,'2022-10-14' where not exists(select 1 from people where tmdb_id=1923);
  insert into topics(id,cat,title,info,fact,sort,tags,src_medium,dst_medium,work,work_at,links,opens_at,closes_at,auto) values
   ('hpkr','us2k','해리 포터와 마법사의 돌','2001년 영국, 미국 영화','제작 소식이 아니라 팬들의 상상이에요',100,array['모험','판타지'],'영화','영화',
    jsonb_build_object('kind','영화','title','해리 포터와 마법사의 돌','original','Harry Potter and the Philosopher''s Stone','year','2001','tmdb_id',671,
      'tmdb','https://www.themoviedb.org/movie/671','poster','https://image.tmdb.org/t/p/w342/8YaP48tVfngbURGldWk1I5odsBK.jpg','genres',jsonb_build_array('모험','판타지'),
      'cast',jsonb_build_array(jsonb_build_object('ch','세베루스 스네이프','name','앨런 릭먼'),jsonb_build_object('ch','알버스 덤블도어','name','리처드 해리스'),
        jsonb_build_object('ch','미네르바 맥고나걸','name','매기 스미스'),jsonb_build_object('ch','루베우스 해그리드','name','로비 콜트레인'))),
    '2099-01-01','[]'::jsonb,'2099-01-01','2099-01-15',
    jsonb_build_object('src','manual','key','movie:671','by','claude-1231','status','pending','at',now(),'note','한국판, 어른 배역 넷. 후보를 David에게 보여 준 뒤 공개'));
  insert into roles(topic_id,pos,ch,orig,gender,descr,slot) values
   ('hpkr',0,'세베루스 스네이프','앨런 릭먼',2,'좀처럼 속을 보이지 않는 마법약 교수','male_lead'),
   ('hpkr',1,'알버스 덤블도어','리처드 해리스',2,'학생들을 지켜보는 호그와트 교장','male_sub'),
   ('hpkr',2,'미네르바 맥고나걸','매기 스미스',1,'엄격하고 공정한 변신술 교수','female_lead'),
   ('hpkr',3,'루베우스 해그리드','로비 콜트레인',2,'해리에게 입학 소식을 전하는 숲지기','male_sub');
  insert into candidates(role_id,name,person_id,pool_id,pick,pick_why,in_set)
   select r.id,p.name,p.id,(select min(c.id) from cast_pool c where c.person_id=p.id and c.kind='actor' and c.region='kr' and not c.blocked),'classic',u.why,true from (values
    (0,0,696,'김명민','《하얀거탑》 장준혁 역'),
    (0,1,1520,'유지태','《비질란테》 조헌 역'),
    (0,2,1468,'김남길','《열혈사제》 김해일 역'),
    (0,3,1625,'박해수','《오징어 게임》 조상우 역'),
    (0,4,1166,'조우진','《내부자들》 조상무 역'),
    (0,5,439,'이희준','《남산의 부장들》 곽상천 역'),
    (1,0,1519,'최민식','《이상한 나라의 수학자》 이학성 역'),
    (1,1,1293,'한석규','《낭만닥터 김사부》 김사부 역'),
    (1,2,2665,'박근형','《추적자》 서동환 회장 역'),
    (1,3,1229,'허준호','《킹덤》 안현 역'),
    (1,4,671,'김윤석','《남한산성》 김상헌 역'),
    (1,5,398,'정동환','《마인》 한 회장 역'),
    (2,0,524,'김혜수','《슈룹》 임화령 역'),
    (2,1,324,'윤여정','《미나리》 순자 역'),
    (2,2,1416,'김서형','《SKY 캐슬》 김주영 역'),
    (2,3,1210,'염혜란','《동백꽃 필 무렵》 홍자영 역'),
    (2,4,453,'이정은','《로스쿨》 김은숙 교수 역'),
    (2,5,1368,'김희애','《퀸메이커》 황도희 역'),
    (3,0,1508,'마동석','《부산행》 상화 역'),
    (3,1,450,'고창석','《영화는 영화다》 봉 감독 역'),
    (3,2,1179,'진선규','《극한직업》 마형사 역'),
    (3,3,693,'박지환','《범죄도시》 장이수 역'),
    (3,4,1557,'김상호','《킹덤》 무영 역'),
    (3,5,1455,'현봉식','《수리남》 박응수 역')) u(pos,k,pid,nm,why)
    join roles r on r.topic_id='hpkr' and r.pos=u.pos
    join people p on p.id=u.pid and p.name=u.nm and p.merged_into is null
   order by u.pos,u.k;
  select count(*) into n from candidates c join roles r on r.id=c.role_id where r.topic_id='hpkr' and c.in_set;
  if n <> 24 then raise exception '후보 수가 다름: %', n; end if;
  if exists(select 1 from roles r left join people p on p.id=r.orig_pid where r.topic_id='hpkr' and p.died is null) then raise exception '원작 배우 연결이 빠짐'; end if;
end $do$;

-- 공개(12/30 PT 23:29 David 결정 "이대로 열기"). 2주
update topics set opens_at=now(), closes_at=now()+interval '14 days', auto=auto||jsonb_build_object('status','approved','decided_at',now()) where id='hpkr' and auto->>'status'='pending';
