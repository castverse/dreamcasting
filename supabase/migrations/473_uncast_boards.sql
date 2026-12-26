-- 473: 배우 미정 작품 세 편(12/26 David 승인, docs/rules/2026-12-26-uncast.md). 드라마 제작은 발표됐고 주연은 미정인 웹툰
-- 표시는 topics.tags의 '배우 미정'(meta가 work를 다시 써도 남음). 발표가 날 때까지 열어 두려고 closes_at은 1년 뒤
insert into topics(id,cat,title,info,fact,sort,tags,src_medium,dst_medium,links,opens_at,closes_at,auto) values ('ahs29','ip2live','아홉수 우리들','수박양 웹툰','드라마 제작 확정, 주연은 아직 미정',60,array['배우 미정'],'웹툰','드라마',
  jsonb_build_array(jsonb_build_object('url','https://m.news.nate.com/view/20260324n33807','label','제작 발표 기사')), now(), now()+interval '365 days',
  jsonb_build_object('src','manual','by','claude-1226','status','approved','uncast',jsonb_build_object('url','https://m.news.nate.com/view/20260324n33807','at','2026-03-24','checked','2026-12-26'))) on conflict (id) do nothing;
insert into topics(id,cat,title,info,fact,sort,tags,src_medium,dst_medium,links,opens_at,closes_at,auto) values ('jyb','ip2live','지는 쪽이 영부인','최유진, 강지영 웹툰','드라마 제작 발표, 주연은 아직 미정',60,array['배우 미정'],'웹툰','드라마',
  jsonb_build_array(jsonb_build_object('url','https://www.xportsnews.com/article/2042254','label','제작 발표 기사')), now(), now()+interval '365 days',
  jsonb_build_object('src','manual','by','claude-1226','status','approved','uncast',jsonb_build_object('url','https://www.xportsnews.com/article/2042254','at','2025-08-19','checked','2026-12-26'))) on conflict (id) do nothing;
insert into topics(id,cat,title,info,fact,sort,tags,src_medium,dst_medium,links,opens_at,closes_at,auto) values ('gss','ip2live','그들이 사귀는 세상','율로 웹툰','남자 주인공 려운 확정, 여자 주인공은 미정',60,array['배우 미정'],'웹툰','드라마',
  jsonb_build_array(jsonb_build_object('url','https://www.spotvnews.co.kr/news/articleView.html?idxno=816091','label','제작 발표 기사')), now(), now()+interval '365 days',
  jsonb_build_object('src','manual','by','claude-1226','status','approved','uncast',jsonb_build_object('url','https://www.spotvnews.co.kr/news/articleView.html?idxno=816091','at','2026-05-12','checked','2026-12-26'))) on conflict (id) do nothing;
insert into roles(topic_id,pos,ch,gender,descr,age_hint,slot) select u.*,'lead' from (values
 ('ahs29',0,'봉우리',1,'잡지사 계약직 편집 디자이너, 스물아홉','29세'),
 ('ahs29',1,'차우리',1,'항공사 승무원, 스물아홉','29세'),
 ('ahs29',2,'김우리',1,'공무원 시험을 준비하는 스물아홉','29세'),
 ('ahs29',3,'김산',2,'레스토랑 ''비스트로 산''의 셰프이자 사장',null),
 ('jyb',0,'조재령',1,'하나로당 3선 의원, 곽현우의 아내','42세'),
 ('jyb',1,'곽현우',2,'법조인 출신 3선 의원, 조재령의 남편','43세'),
 ('gss',0,'신세울',1,'브랜드 디자이너',null)) u(tid,pos,ch,g,d,age)
 where not exists (select 1 from roles r where r.topic_id=u.tid and r.ch=u.ch) order by 1,2;
insert into candidates(role_id,name,person_id,pool_id,pick,pick_why)
 select r.id,u.nm,p.person_id,p.id,'classic',u.why from (values
 ('ahs29','봉우리',0,'김혜윤','《선재 업고 튀어》 임솔 역'),
 ('ahs29','봉우리',1,'남지현','《굿파트너》 한유리 역'),
 ('ahs29','봉우리',2,'이혜리','《응답하라 1988》 성덕선 역'),
 ('ahs29','봉우리',3,'하윤경','《이상한 변호사 우영우》 최수연 역'),
 ('ahs29','봉우리',4,'표예진','《모범택시》 안고은 역'),
 ('ahs29','봉우리',5,'조이현','《견우와 선녀》 박성아 역'),
 ('ahs29','차우리',0,'박규영','《사이코지만 괜찮아》 남주리 역'),
 ('ahs29','차우리',1,'설인아','《사내맞선》 진영서 역'),
 ('ahs29','차우리',2,'박지현','《재벌집 막내아들》 모현민 역'),
 ('ahs29','차우리',3,'정수정','《슬기로운 감빵생활》 김지호 역'),
 ('ahs29','차우리',4,'김지은','《천원짜리 변호사》 백마리 역'),
 ('ahs29','차우리',5,'원지안','《D.P.》 문영옥 역'),
 ('ahs29','김우리',0,'주현영','《이상한 변호사 우영우》 동그라미 역'),
 ('ahs29','김우리',1,'이유미','《오징어 게임》 지영 역'),
 ('ahs29','김우리',2,'김다미','《그 해 우리는》 국연수 역'),
 ('ahs29','김우리',3,'고아성','《라이프 온 마스》 윤나영 역'),
 ('ahs29','김우리',4,'정지소','《기생충》 다혜 역'),
 ('ahs29','김우리',5,'소주연','《낭만닥터 김사부 2》 윤아름 역'),
 ('ahs29','김산',0,'이상이','《갯마을 차차차》 지성현 역'),
 ('ahs29','김산',1,'위하준','《작은 아씨들》 최도일 역'),
 ('ahs29','김산',2,'안효섭','《사내맞선》 강태무 역'),
 ('ahs29','김산',3,'강태오','《이상한 변호사 우영우》 이준호 역'),
 ('ahs29','김산',4,'장동윤','《조선로코 녹두전》 전녹두 역'),
 ('ahs29','김산',5,'공명','《멜로가 체질》 추재훈 역'),
 ('jyb','조재령',0,'신민아','《보좌관》 강선영 역'),
 ('jyb','조재령',1,'신현빈','《슬기로운 의사생활》 장겨울 역'),
 ('jyb','조재령',2,'한효주','《무빙》 이미현 역'),
 ('jyb','조재령',3,'이다희','《검색어를 입력하세요 WWW》 차현 역'),
 ('jyb','조재령',4,'천우희','《멜로가 체질》 임진주 역'),
 ('jyb','조재령',5,'손예진','《사랑의 불시착》 윤세리 역'),
 ('jyb','곽현우',0,'이준혁','《60일, 지정생존자》 오영석 역'),
 ('jyb','곽현우',1,'이진욱','《나인》 박선우 역'),
 ('jyb','곽현우',2,'주지훈','《하이에나》 윤희재 역'),
 ('jyb','곽현우',3,'김무열','《정직한 후보》 박희철 역'),
 ('jyb','곽현우',4,'이동욱','《진심이 닿다》 권정록 역'),
 ('jyb','곽현우',5,'손석구','《60일, 지정생존자》 차영진 역'),
 ('gss','신세울',0,'전여빈','《빈센조》 홍차영 역'),
 ('gss','신세울',1,'정소민','《이번 생은 처음이라》 윤지호 역'),
 ('gss','신세울',2,'김지원','《쌈, 마이웨이》 최애라 역'),
 ('gss','신세울',3,'신혜선','《비밀의 숲》 영은수 역'),
 ('gss','신세울',4,'안은진','《슬기로운 의사생활》 추민하 역'),
 ('gss','신세울',5,'진기주','《초면에 사랑합니다》 정갈희 역')) u(tid,ch,k,nm,why)
 join roles r on r.topic_id=u.tid and r.ch=u.ch join cast_pool p on p.name=u.nm and p.kind='actor' and p.region='kr' and not p.blocked
 where not exists (select 1 from candidates c where c.role_id=r.id and c.name=u.nm) order by u.tid,r.pos,u.k;
