-- 483: 《하루만 네가 되고 싶어》를 배우 미정 칸에 다시 엶(12/28 David 승인, docs/rules/2026-12-26-uncast.md)
-- 12/20에 표 없이 닫힌 판이라 표를 옮길 것이 없음. 자료만 바꾸고 함수는 그대로
update topics set tags=case when '배우 미정'=any(tags) then tags else array['배우 미정']||tags end,
  info='삼 웹툰', fact='신혜선, 안효섭이 출연을 논의 중이고 확정 발표는 아직이에요',
  links=jsonb_build_array(jsonb_build_object('url','https://m.news.nate.com/view/20261123n11330','label','출연 논의 기사')),
  auto=auto||jsonb_build_object('uncast',jsonb_build_object('url','https://m.news.nate.com/view/20261123n11330','at','2026-11-23','checked','2026-12-29')),
  opens_at=now(), closes_at=now()+interval '365 days', closed_at=null, settled_at=null
 where id='prt343155' and closed_at is not null;
with u(ch,nm,why) as (values
 ('메데이아','신혜선','《철인왕후》 김소용 역'),
 ('메데이아','고윤정','《환혼: 빛과 그림자》 진부연 역'),
 ('메데이아','김지원','《눈물의 여왕》 홍해인 역'),
 ('메데이아','노윤서','《우리들의 블루스》 방영주 역'),
 ('메데이아','이주빈','《눈물의 여왕》 천다혜 역'),
 ('메데이아','이이담','《공작도시》 김이설 역'),
 ('이아로스','안효섭','《홍천기》 하람 역'),
 ('이아로스','이재욱','《환혼》 장욱 역'),
 ('이아로스','위하준','《작은 아씨들》 최도일 역'),
 ('이아로스','문상민','《슈룹》 성남대군 역'),
 ('이아로스','려운','《꽃선비 열애사》 강산 역'),
 ('프시케','채수빈','《구르미 그린 달빛》 조하연 역'),
 ('프시케','조이현','《견우와 선녀》 박성아 역'),
 ('프시케','김혜윤','《어쩌다 발견한 하루》 은단오 역'),
 ('프시케','노정의','《하이라키》 정재이 역'),
 ('프시케','최리','《도깨비》 박경미 역')),
 x as (select r.id rid,u.nm,u.why,p.id pool,p.person_id pid from u join roles r on r.topic_id='prt343155' and r.ch=u.ch
   join cast_pool p on p.name=u.nm and p.kind='actor' and p.region='kr' and not p.blocked),
 up as (update candidates c set in_set=true,pick='classic',pick_why=x.why from x where c.role_id=x.rid and c.name=x.nm returning c.id)
insert into candidates(role_id,name,person_id,pool_id,pick,pick_why)
 select x.rid,x.nm,x.pid,x.pool,'classic',x.why from x
 where not exists (select 1 from candidates c where c.role_id=x.rid and c.name=x.nm);
-- 나머지 옛 후보는 숨김(지우지 않음)
update candidates c set in_set=false from roles r where r.id=c.role_id and r.topic_id='prt343155'
 and ((r.ch='메데이아' and c.name in ('주현영','최유주')) or (r.ch='프시케' and c.name in ('고윤정','채서진','한보배')) or (r.ch='이아로스' and c.name in ('남해준','이명로','노재원')));
