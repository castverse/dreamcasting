-- 배역 태그(11/28 확정): 캐릭터 유형 16(A, 대표 1개), 서사 속 자리 10(B, 보조), 세계와 직업 10(C, 걸러 보기)
-- 붙이는 법: 배역 설명, 원작 줄거리, 장르와 원작 매체를 근거로 목록 안에서만 고름. 태그마다 근거(why)와 확신도(conf)
--   conf 0.7 이상은 바로 공개(live), 아래는 운영자 검토(review). 이후 유저 교정(맞아요, 아니에요)이 5표 이상 70% 반대면 다시 검토
-- A 유형은 이미지 결 두 축을 가짐: light(밝음 +1, 어둠 -1), soft(부드러움 +1, 강함 -1). 배우 이미지 변신 지수에 씀
-- 나이, 외모나 신체, 인종이나 국적 기준 태그는 만들지 않음

create table if not exists public.role_tag_def(
  id text primary key, grp text not null check (grp in ('A','B','C')), label text not null, blurb text, light real, soft real, ord int not null);
alter table public.role_tag_def enable row level security;
drop policy if exists role_tag_def_read on public.role_tag_def;
create policy role_tag_def_read on public.role_tag_def for select using (true);

create table if not exists public.role_tag(
  role_id bigint not null references public.roles(id) on delete cascade, tag_id text not null references public.role_tag_def(id),
  main boolean not null default false, conf real not null default .8, src text not null default 'claude', why text,
  status text not null default 'live' check (status in ('live','review','off')), at timestamptz not null default now(),
  primary key (role_id, tag_id));
create index if not exists role_tag_tag on public.role_tag(tag_id) where status = 'live';
alter table public.role_tag enable row level security;
drop policy if exists role_tag_read on public.role_tag;
create policy role_tag_read on public.role_tag for select using (status = 'live');

insert into public.role_tag_def(id, grp, label, blurb, light, soft, ord) values
 ('genius','A','천재형','비상한 두뇌, 기억력, 타고난 재능',0,-.3,1),
 ('fatal','A','치명적 매력','팜므파탈, 옴므파탈. 매력으로 판을 흔드는 인물',-.6,-.6,2),
 ('sweet','A','다정한 순정파','한 사람만 바라보는 따뜻한 마음',1,1,3),
 ('cold','A','차가운 완벽주의자','겉은 차갑고 속은 깊은 인물',-.3,-.6,4),
 ('warrior','A','강철 멘탈 전사','걸크러시, 몸으로 싸우는 인물',.3,-1,5),
 ('prank','A','능청스러운 장난꾼','여유와 농담으로 판을 쥐는 인물',1,.3,6),
 ('charisma','A','냉혹한 카리스마','말 한마디로 상대를 누르는 압도감',-.8,-1,7),
 ('pure','A','순수 무해형','맑고 꾸밈없는 인물',1,1,8),
 ('wounded','A','상처 입은 영혼','지난 상처를 품고 사는 인물',-.6,.6,9),
 ('ambition','A','야망가','권력과 성공을 향해 달리는 인물',-.4,-.7,10),
 ('villain','A','섬뜩한 악역','보는 사람을 얼어붙게 하는 악',-1,-.8,11),
 ('noble','A','기품 있는 상류층','타고난 품격과 여유',.3,.2,12),
 ('quirky','A','엉뚱 발랄','예측할 수 없는 에너지',1,.6,13),
 ('loner','A','고독한 이방인','어디에도 속하지 않는 외로운 인물',-.5,-.3,14),
 ('underdog','A','밑바닥에서 정상으로','가장 낮은 곳에서 올라가는 인물',.6,-.4,15),
 ('helper','A','헌신적인 조력자','주인공 곁을 지키는 인물',.6,.8,16),
 ('revenge','B','복수극 주인공',null,null,null,21),
 ('reborn','B','회귀 환생 빙의',null,null,null,22),
 ('awaken','B','버림받은 뒤 각성',null,null,null,23),
 ('contract','B','계약 관계','계약 결혼, 계약 연애, 정략결혼',null,null,24),
 ('triangle','B','삼각관계의 축',null,null,null,25),
 ('firstlove','B','첫사랑',null,null,null,26),
 ('secret','B','숨겨진 정체',null,null,null,27),
 ('rival','B','라이벌',null,null,null,28),
 ('mentor','B','멘토',null,null,null,29),
 ('mastermind','B','흑막',null,null,null,30),
 ('chaebol','C','재벌',null,null,null,41),
 ('royal','C','왕실과 귀족',null,null,null,42),
 ('fantasy','C','무협 판타지 헌터',null,null,null,43),
 ('medical','C','의료',null,null,null,44),
 ('law','C','법조',null,null,null,45),
 ('police','C','형사와 수사',null,null,null,46),
 ('idol','C','아이돌과 연예계',null,null,null,47),
 ('school','C','학교와 청춘',null,null,null,48),
 ('military','C','군인',null,null,null,49),
 ('office','C','직장',null,null,null,50)
on conflict (id) do update set grp = excluded.grp, label = excluded.label, blurb = excluded.blurb, light = excluded.light, soft = excluded.soft, ord = excluded.ord;

-- 첫 태깅(공개 배역 44개). 형식: 배역 id, 대표 유형, 보조 태그들, 확신도, 근거
with s(rid, a, more, conf, why) as (values
 (11,'underdog','{reborn,fantasy}',.6,'죽을 때마다 상대 능력을 복사하는 헌터(배역 설명). 원작 줄거리 정보가 적어 검토 필요'),
 (15,'sweet','{firstlove,triangle}',.85,'네 남녀의 슬픈 사랑, 은서만 바라보는 오빠'),
 (16,'pure','{firstlove,triangle}',.85,'운명에 휘말리는 맑은 여주인공'),
 (17,'cold','{triangle,chaebol}',.8,'은서를 사랑하게 되는 부잣집 아들'),
 (5,'underdog','{secret,fantasy}',.9,'최약체 E급에서 최강 헌터가 되는 주인공'),
 (6,'warrior','{fantasy}',.9,'한국 유일의 여성 S급 헌터'),
 (18,'quirky','{contract,office}',.9,'콤플렉스에도 당당한 파티쉐, 계약 연애'),
 (19,'cold','{contract,chaebol}',.85,'까칠한 레스토랑 사장, 계약 연애 상대'),
 (27,'sweet','{firstlove}',.9,'첫눈에 반한 한 사람을 끝까지 기다림'),
 (28,'noble','{firstlove,triangle}',.75,'부유한 집안의 딸, 첫사랑과 약혼자 사이의 선택'),
 (32,'wounded','{revenge,school}',.95,'학창 시절 괴롭힘의 상처, 치밀한 복수'),
 (33,'villain','{rival}',.9,'복수의 대상이 되는 가해자'),
 (7,'underdog','{reborn,idol}',.9,'데뷔 못 하면 죽는 아이돌 지망생, 빙의'),
 (29,'loner','{secret,fantasy}',.9,'900년을 살아온 불멸의 도깨비'),
 (30,'quirky','{secret,fantasy}',.75,'기억을 잃은 저승사자, 엉뚱한 일상'),
 (31,'pure','{firstlove,school}',.85,'도깨비 신부, 밝은 고등학생'),
 (12,'charisma','{rival}',.8,'주먹으로 학교를 휘어잡다 조직의 세계로'),
 (13,'noble','{triangle,chaebol}',.8,'재벌가 딸, 두 남자 사이의 축'),
 (14,'genius','{rival,law}',.85,'전교 1등, 검사가 된 친구이자 라이벌'),
 (42,'cold','{secret,fantasy}',.85,'400년을 숨어 산 외계인 대학 강사'),
 (43,'quirky','{idol}',.9,'옆집 사는 한류 스타'),
 (44,'sweet','{triangle,chaebol}',.8,'송이만 바라보는 재벌가 아들'),
 (22,'genius','{mastermind}',.95,'천재 화학 교사가 범죄의 정점에 섬'),
 (23,'wounded','{}',.75,'월터의 파트너, 무너지는 청춘'),
 (34,'ambition','{chaebol}',.8,'패러글라이딩 사고로 북한에 불시착한 재벌 딸 사업가'),
 (35,'cold','{military}',.85,'깐깐한 북한군 장교'),
 (9,'warrior','{contract,royal}',.8,'원정에서 돌아온 기사, 정략결혼'),
 (10,'wounded','{contract,royal}',.85,'말을 더듬는 공작 영애, 정략결혼'),
 (36,'quirky','{school}',.9,'쌍문동 골목의 밝은 고등학생'),
 (37,'genius','{firstlove}',.85,'바둑 천재'),
 (38,'cold','{triangle,firstlove,school}',.8,'무뚝뚝하지만 속 깊은 첫사랑'),
 (39,'underdog','{revenge}',.9,'무릎 한 번 꿇지 않은 청년의 창업 신화와 복수'),
 (40,'genius','{triangle}',.8,'아이큐 높은 매니저, 새로이를 향한 직진'),
 (41,'villain','{rival,chaebol}',.85,'재벌 갑질의 상징'),
 (1,'fatal','{secret,royal}',.85,'눈만 마주쳐도 기절할 만큼 아름다운 서왕국 왕자'),
 (2,'cold','{awaken,royal}',.9,'완벽한 황후, 황제에게 버림받은 뒤 재혼'),
 (3,'charisma','{triangle,royal}',.8,'동대제국 황제'),
 (4,'fatal','{triangle,royal}',.85,'황제의 총애를 받는 도망 노예'),
 (20,'quirky','{secret,office}',.85,'남장하고 커피숍에서 일하는 소녀 가장'),
 (21,'prank','{triangle,chaebol}',.8,'자유분방한 재벌 3세 사장'),
 (24,'quirky','{firstlove,office}',.75,'뉴욕의 청춘, 홀로서기'),
 (25,'sweet','{firstlove}',.8,'레이철만 바라보는 고생물학자'),
 (26,'prank','{idol}',.85,'능청스러운 배우 지망생'),
 (8,'prank','{reborn,fantasy}',.9,'아이의 몸으로 환생한 매화검존'))
, rows as (
  select rid, a tag, true main, conf, why from s
  union all select rid, unnest(more::text[]), false, conf, why from s)
insert into public.role_tag(role_id, tag_id, main, conf, src, why, status)
select r.rid, r.tag, r.main, r.conf, 'claude', r.why, case when r.conf >= .7 then 'live' else 'review' end
from rows r join public.roles ro on ro.id = r.rid
on conflict (role_id, tag_id) do update set main = excluded.main, conf = excluded.conf, why = excluded.why, status = excluded.status, at = now();

-- 배역 탭: 태그별 배역 목록(공개 판만). tag 없으면 전체. 현재 1위 후보와 내 표 여부
create or replace function public.role_catalog(tag text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  with rs as (
    select ro.id, ro.ch, ro.descr, ro.slot, ro.gender, t.id tid, t.title, t.cat, coalesce(t.work->>'poster','') poster, t.closes_at,
      (select jsonb_agg(jsonb_build_object('id', d.id, 'g', d.grp, 'l', d.label) order by rt.main desc, d.ord) from role_tag rt join role_tag_def d on d.id = rt.tag_id where rt.role_id = ro.id and rt.status = 'live') tags,
      (select jsonb_build_object('name', c.name, 'pid', c.person_id, 'v', z.s) from (select v.candidate_id, sum(v.weight) s from votes v where v.role_id = ro.id group by 1 order by 2 desc limit 1) z join candidates c on c.id = z.candidate_id) top,
      (select count(*) from candidates c where c.role_id = ro.id and coalesce(c.in_set, true)) cands,
      exists (select 1 from votes v where v.role_id = ro.id and v.user_id = auth.uid()) mine
    from roles ro join topics t on t.id = ro.topic_id
    where coalesce(t.opens_at, now()) <= now() and t.closed_at is null and coalesce(ro.kind,'cast') <> 'opt'
      and (role_catalog.tag is null or exists (select 1 from role_tag rt where rt.role_id = ro.id and rt.tag_id = role_catalog.tag and rt.status = 'live')))
  select jsonb_build_object(
    'roles', coalesce((select jsonb_agg(to_jsonb(rs) order by rs.closes_at, rs.title, rs.id) from rs), '[]'),
    'counts', (select jsonb_object_agg(tag_id, n) from (select rt.tag_id, count(*) n from role_tag rt join roles ro on ro.id = rt.role_id join topics t on t.id = ro.topic_id
               where rt.status = 'live' and coalesce(t.opens_at, now()) <= now() and t.closed_at is null group by 1) c)) $$;
grant execute on function public.role_catalog(text) to anon, authenticated;
