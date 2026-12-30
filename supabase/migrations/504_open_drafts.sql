-- 504: 승인 대기 초안 10편의 배역과 후보를 정리해 엶(12/30 David 승인, docs/rules/2026-12-30-open-drafts.md). 자료만 바꾸고 함수는 그대로
-- 1. 배역 이름, 원작 배우, 소개
with u(tid,p,ch,orig,slot,g,d) as (values
 ('aum165213',0,'이자성','이정재','male_lead',2,'골드문에 잠입한 지 8년, 이인자의 오른팔이 된 경찰'),
 ('aum165213',1,'강형철','최민식','male_sub',2,'잠입 작전을 설계한 경찰청 수사 과장'),
 ('aum165213',2,'정청','황정민','male_lead',2,'이자성을 브라더라 부르는 골드문의 실세'),
 ('aum165213',3,'이중구','박성웅','male_sub',2,'정청과 후계 자리를 다투는 골드문의 간부'),
 ('aum165213',4,'신우','송지효','female_sub',1,'바둑 선생으로 지내며 이자성과 경찰을 잇는 사람'),
 ('aum363579',0,'이정출','송강호','male_lead',2,'의열단을 쫓는 조선인 출신 일본 경찰'),
 ('aum363579',1,'연계순','한지민','female_lead',1,'의열단의 핵심 단원'),
 ('aum363579',2,'조회령','신성록','male_sub',2,'김우진과 함께 움직이는 의열단원'),
 ('aum363579',3,'김우진','공유','male_lead',2,'경성에서 의열단을 이끄는 리더'),
 ('aum363579',4,'하시모토','엄태구','male_sub',2,'이정출과 함께 의열단을 쫓는 일본 경찰'),
 ('aut67391',0,'김제하','지창욱','male_lead',2,'전쟁 용병 출신의 보디가드'),
 ('aut67391',1,'최유진','송윤아','female_lead',1,'재벌가의 딸이자 대선 후보의 아내'),
 ('aut67391',2,'장세준','조성하','male_sub',2,'대권에 다가선 정치인, 최유진의 남편'),
 ('aut67391',3,'고안나','윤아','female_sub',1,'세상과 떨어져 숨어 지내 온 사람'),
 ('aut44821',0,'최영','이민호','male_lead',2,'공민왕을 지키는 우달치 부대의 대장'),
 ('aut44821',1,'유은수','김희선','female_lead',1,'어느 날 고려로 가게 된 현대의 성형외과 의사'),
 ('aut44821',2,'기철','유오성','male_sub',2,'원나라를 등에 업은 고려의 권력자'),
 ('aut44821',3,'최상궁','김미경','female_sub',1,'궁을 지키는 최영의 고모'),
 ('aum1058424',0,'범석','황정민','male_lead',2,'호포항 출장소의 소장'),
 ('aum1058424',1,'성애','정호연','female_lead',1,'호포항의 순경'),
 ('aum1058424',2,'성기','조인성','male_sub',2,'호포항의 청년이자 사냥꾼'),
 ('aum976893',0,'히라야마','야쿠쇼 코지','male_lead',2,'도쿄의 공중화장실을 청소하며 하루를 정성껏 사는 남자'),
 ('aum976893',1,'니코','나카노 아리사','female_lead',1,'어느 날 히라야마를 찾아온 조카'),
 ('aum976893',2,'다카시','에모토 토키오','male_sub',2,'히라야마와 함께 일하는 젊은 동료'),
 ('aum976893',3,'아야','아오이 야마다','female_sub',1,'다카시가 마음에 둔 사람'),
 ('aut76331',4,'로건 로이','브라이언 콕스','male_sub',2,'미디어 제국 웨이스타 로이코를 세운 회장'),
 ('aut1420',4,'윈스턴 비숍','라몬 모리스','male_sub',2,'해외에서 농구 선수로 뛰다 돌아온 룸메이트')),
up as (update roles r set ch=u.ch,orig=u.orig,slot=u.slot,gender=u.g,descr=u.d from u where r.topic_id=u.tid and r.pos=u.p returning r.id)
insert into roles(topic_id,pos,ch,orig,slot,gender,descr,stage,kind)
 select tid,p,ch,orig,slot,g,d,'dream','actor' from u where not exists (select 1 from roles r where r.topic_id=u.tid and r.pos=u.p);
-- 2. 원작 출연진과 장르 이름
update topics t set work=t.work||jsonb_build_object('cast',(select jsonb_agg(jsonb_build_object('ch',r.ch,'name',r.orig) order by r.pos) from roles r where r.topic_id=t.id)),
 tags=array_replace(array_replace(t.tags,'Action & Adventure','액션'),'Sci-Fi & Fantasy','판타지')
 where t.id in ('aum165213','aum363579','aut67391','aut44821','aum1058424','aut293607','aum969681','aut76331','aut1420','aum976893');
-- 3. 후보: 목록에 없는 후보는 숨기고(지우지 않음) 없던 후보를 더함
with l(tid,p,ns) as (values
 ('aum165213',0,'이제훈 박해수 남궁민 이준혁 이현욱 손석구'),
 ('aum165213',1,'신하균 허성태 조재윤 설경구 김윤석 이성민'),
 ('aum165213',2,'조우진 진선규 이희준 류승룡 윤경호 구교환'),
 ('aum165213',3,'김무열 박지환 현봉식 최귀화 김성오'),
 ('aum165213',4,'전종서 김다미 이주영 박소담 전여빈'),
 ('aum363579',0,'박해일 이성민 설경구 유해진 류승룡 신하균'),
 ('aum363579',1,'하윤경 김지원 박소담 김유정 이유미 박지현'),
 ('aum363579',2,'허남준 이상이 이준혁 김남희 윤시윤'),
 ('aum363579',3,'강동원 조인성 이동욱 이제훈 손석구 남궁민'),
 ('aum363579',4,'위하준 이현욱 이희준 김재욱 구교환'),
 ('aut67391',0,'이재욱 이도현 위하준 안보현 박형식 로운'),
 ('aut67391',1,'이시영 이엘 박효주 송혜교 한지민'),
 ('aut67391',2,'허성태 조재윤 박희순 이성민'),
 ('aut67391',3,'노윤서 김세정 정호연 신시아 노정의 고윤정'),
 ('aut44821',0,'이재욱 안효섭 변우석 박보검 위하준'),
 ('aut44821',1,'진기주 김지원 하윤경 표예진 이유미 한소희'),
 ('aut44821',2,'오의식 임주환 김주헌 박해수 김재욱 안보현'),
 ('aut44821',3,'서영희 라미란 문소리 염혜란'),
 ('aum969681',0,'홍경 최우식 이재욱 문상민'),
 ('aum969681',1,'채원빈 신시아 노윤서 고윤정 김다미'),
 ('aum969681',2,'이제훈 박성훈 류준열 이희준 진선규'),
 ('aum969681',3,'김혜윤 신수현 박주현 노정의'),
 ('aut76331',4,'최민식 김갑수 손현주 천호진 이성민'),
 ('aut1420',4,'이상이 곽동연 이학주 최우식')),
h as (update candidates c set in_set=(c.name=any(string_to_array(l.ns,' '))) from l join roles r on r.topic_id=l.tid and r.pos=l.p where c.role_id=r.id returning c.id)
insert into candidates(role_id,name,person_id,pool_id,pick,pick_why)
 select r.id,n,cp.person_id,cp.id,'classic','' from l cross join unnest(string_to_array(l.ns,' ')) n join roles r on r.topic_id=l.tid and r.pos=l.p
 join cast_pool cp on cp.name=n and cp.kind='actor' and cp.region='kr' and not cp.blocked
 where not exists (select 1 from candidates c where c.role_id=r.id and c.name=n);
-- 4. 후보 소개는 대표 배역으로
with w as (select split_part(x,'=',1) nm,split_part(x,'=',2)||' 역' why from unnest(string_to_array('이제훈=《시그널》 박해영|박해수=《오징어 게임》 조상우|남궁민=《김과장》 김성룡|이준혁=《비밀의 숲》 서동재|이현욱=《마인》 한지용|손석구=《나의 해방일지》 구씨|신하균=《괴물》 이동식|허성태=《오징어 게임》 장덕수|조재윤=《태양의 후예》 진영수|설경구=《불한당: 나쁜 놈들의 세상》 한재호|김윤석=《추격자》 엄중호|이성민=《재벌집 막내아들》 진양철|조우진=《내부자들》 조상무|진선규=《범죄도시》 위성락|이희준=《남산의 부장들》 곽상천|류승룡=《극한직업》 고반장|윤경호=《중증외상센터》 한유림|구교환=《D.P.》 한호열|김무열=《범죄도시4》 백창기|박지환=《범죄도시》 장이수|현봉식=《D.P.》 천용덕|최귀화=《범죄도시》 전일만|김성오=《아저씨》 종석|전종서=《콜》 영숙|김다미=《마녀》 구자윤|이주영=《이태원 클라쓰》 마현이|박소담=《특송》 장은하|전여빈=《빈센조》 홍차영|박해일=《헤어질 결심》 장해준|유해진=《택시운전사》 황태술|강동원=《검은 사제들》 최부제|조인성=《안시성》 양만춘|이동욱=《도깨비》 저승사자|김남희=《미스터 션샤인》 모리 타카시|윤시윤=《녹두꽃》 백이현|위하준=《작은 아씨들》 최도일|김재욱=《보이스》 모태구|이재욱=《환혼》 장욱|이도현=《더 글로리》 주여정|안보현=《이태원 클라쓰》 장근원|박형식=《힘쎈여자 도봉순》 안민혁|로운=《연모》 정지운|박희순=《마이 네임》 최무진|노윤서=《우리들의 블루스》 방영주|김세정=《사내맞선》 신하리|정호연=《오징어 게임》 강새벽|신시아=《마녀 2》 소녀|노정의=《하이라키》 정재이|고윤정=《무빙》 장희수|안효섭=《홍천기》 하람|변우석=《선재 업고 튀어》 류선재|박보검=《구르미 그린 달빛》 이영|서영희=《추격자》 김미진|라미란=《응답하라 1988》 라미란|문소리=《오아시스》 한공주|염혜란=《더 글로리》 강현남|최민식=《파묘》 김상덕|김갑수=《미스터 션샤인》 황은산|손현주=《추적자》 백홍석|천호진=《황금빛 내 인생》 서태수|이상이=《갯마을 차차차》 지성현|곽동연=《빈센조》 장한서|이학주=《부부의 세계》 박인규|최우식=《기생충》 기우|김지원=《눈물의 여왕》 홍해인|하윤경=《이상한 변호사 우영우》 최수연|김유정=《해를 품은 달》 어린 연우|이유미=《오징어 게임》 지영|박지현=《재벌집 막내아들》 모현민|한소희=《마이 네임》 윤지우|표예진=《모범택시》 안고은|송혜교=《더 글로리》 문동은|한지민=《눈이 부시게》 김혜자|홍경=《약한영웅 Class 1》 오범석|채원빈=《이토록 친밀한 배신자》 장하빈|김혜윤=《선재 업고 튀어》 임솔|박주현=《인간수업》 배규리|류준열=《응답하라 1988》 김정환|박성훈=《더 글로리》 전재준|문상민=《슈룹》 성남대군','|')) x)
update candidates c set pick='classic',pick_why=w.why from w,roles r where r.id=c.role_id and r.topic_id in ('aum165213','aum363579','aut67391','aut44821','aum1058424','aut293607','aum969681','aut76331','aut1420','aum976893') and c.name=w.nm;
update candidates c set pick_why=replace(replace(replace(c.pick_why,'고붐석','범석'),'고성기','성기'),'조훼령','조회령') from roles r where r.id=c.role_id and r.topic_id in ('aum1058424','aum363579') and c.pick_why ~ '고붐석|고성기|조훼령';
update candidates set in_set=false where id in (10249,10617); -- 후보 수 맞춤
-- 5. 열기. 마감은 한꺼번에 몰리지 않게 17일에서 30일로 나눔
with u(tid,d) as (values ('aum165213',28),
 ('aum363579',24),
 ('aut67391',20),
 ('aut44821',17),
 ('aum1058424',30),
 ('aut293607',21),
 ('aum969681',30),
 ('aut76331',26),
 ('aut1420',19),
 ('aum976893',22))
update topics t set opens_at=now(),closes_at=now()+make_interval(days=>u.d),auto=t.auto||jsonb_build_object('status','approved','decided_at',now(),'by','ops1230')
 from u where t.id=u.tid and t.auto->>'status'='pending';
-- 6. 첫 방문에 보여 줄 알려진 작품
update app_config set v=jsonb_set(v,'{works}',(select jsonb_agg(distinct x) from jsonb_array_elements(v->'works'||'["신세계","밀정","신의","호프","스파이더맨: 브랜드 뉴 데이","석세션"]'::jsonb) x)) where k='first_fame';
