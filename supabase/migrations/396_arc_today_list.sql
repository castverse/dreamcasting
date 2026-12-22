-- 오늘의 도감: 하루 한 장(무작위)에서 널리 알려진 작품, 배우, 배역 아홉 장으로 (2026-12-22 David)
-- 규칙: docs/rules/2026-12-22-today-cards.md
create table if not exists public.arc_pick(kind text not null check (kind in ('work','actor')), ref text not null, ok boolean not null default true, at timestamptz not null default now(), primary key(kind, ref));
alter table public.arc_pick enable row level security;
revoke all on public.arc_pick from anon, authenticated;
comment on table public.arc_pick is '오늘의 도감에 나올 작품(kind work, ref ip_work.key)과 빼는 배우(kind actor, ref people.id, ok false)';

insert into arc_pick(kind, ref)
select distinct 'work', w.key from (values ('모래시계',1995),('여명의 눈동자',1991),('허준',1999),('대장금',2003),('주몽',2006),('선덕여왕',2009),('동이',2010),('이산',2007),('태조 왕건',2000),('불멸의 이순신',2004),('대조영',2006),('추노',2010),('성균관 스캔들',2010),('뿌리깊은 나무',2011),('구르미 그린 달빛',2016),('육룡이 나르샤',2015),('기황후',2013),('미스터 션샤인',2018),('킹덤',2019),('옷소매 붉은 끝동',2021),('연인',2023),('슈룹',2022),('정도전',2014),('가을동화',2000),('겨울연가',2002),('천국의 계단',2003),('파리의 연인',2004),('발리에서 생긴 일',2004),('내 이름은 김삼순',2005),('풀하우스',2004),('미안하다, 사랑한다',2004),('궁',2006),('커피프린스 1호점',2007),('하얀거탑',2007),('베토벤 바이러스',2008),('꽃보다 남자',2009),('아이리스',2009),('시크릿 가든',2010),('미남이시네요',2009),('제빵왕 김탁구',2010),('드림하이',2011),('최고의 사랑',2011),('신사의 품격',2012),('추적자',2012),('응답하라 1997',2012),('응답하라 1994',2013),('응답하라 1988',2015),('상속자들',2013),('너의 목소리가 들려',2013),('주군의 태양',2013),('괜찮아 사랑이야',2014),('미생',2014),('밀회',2014),('피노키오',2014),('그녀는 예뻤다',2015),('태양의 후예',2016),('도깨비',2016),('또 오해영',2016),('닥터스',2016),('W(더블유)',2016),('푸른 바다의 전설',2016),('낭만닥터 김사부',2016),('디어 마이 프렌즈',2016),('쌈, 마이웨이',2017),('비밀의 숲',2017),('슬기로운 감빵생활',2017),('황금빛 내 인생',2017),('품위있는 그녀',2017),('힘쎈여자 도봉순',2017),('당신이 잠든 사이에',2017),('나의 아저씨',2018),('밥 잘 사주는 예쁜 누나',2018),('김비서가 왜 그럴까',2018),('백일의 낭군님',2018),('SKY 캐슬',2018),('라이브',2018),('눈이 부시게',2019),('열혈사제',2019),('호텔 델루나',2019),('동백꽃 필 무렵',2019),('사랑의 불시착',2019),('스토브리그',2019),('멜로가 체질',2019),('왕이 된 남자',2019),('어쩌다 발견한 하루',2019),('이태원 클라쓰',2020),('부부의 세계',2020),('슬기로운 의사생활',2020),('하이에나',2020),('스위트홈',2020),('경이로운 소문',2020),('펜트하우스',2020),('여신강림',2020),('철인왕후',2020),('스타트업',2020),('청춘기록',2020),('악의 꽃',2020),('빈센조',2021),('모범택시',2021),('괴물',2021),('갯마을 차차차',2021),('오징어 게임',2021),('지옥',2021),('D.P.',2021),('그 해 우리는',2021),('마이 네임',2021),('술꾼도시여자들',2021),('유미의 세포들',2021),('지금 우리 학교는',2022),('사내맞선',2022),('스물다섯 스물하나',2022),('나의 해방일지',2022),('우리들의 블루스',2022),('이상한 변호사 우영우',2022),('환혼',2022),('재벌집 막내아들',2022),('더 글로리',2022),('약한영웅',2022),('작은 아씨들',2022),('천원짜리 변호사',2022),('카지노',2022),('일타 스캔들',2023),('닥터 차정숙',2023),('무빙',2023),('힘쎈여자 강남순',2023),('마스크걸',2023),('정신병동에도 아침이 와요',2023),('웰컴투 삼달리',2023),('내 남편과 결혼해줘',2024),('살인자ㅇ난감',2024),('선재 업고 튀어',2024),('굿파트너',2024),('정년이',2024),('정숙한 세일즈',2024),('지옥에서 온 판사',2024),('킬러들의 쇼핑몰',2024),('중증외상센터',2025),('폭싹 속았수다',2025),('미지의 서울',2025),('폭군의 셰프',2025),('언젠가는 슬기로울 전공의생활',2025),('태풍상사',2025),('순풍산부인과',1998),('거침없이 하이킥!',2006),('지붕뚫고 하이킥!',2009),('남자 셋 여자 셋',1996),('논스톱',2000),('보이스',2017),('구미호뎐',2020),('쇼핑왕 루이',2016),('질투의 화신',2016),('연애의 발견',2014),('내 아이디는 강남미인',2018),('역도요정 김복주',2016),('치즈인더트랩',2016),('그 겨울, 바람이 분다',2013),('굿 닥터',2013),('김과장',2017),('내조의 여왕',2009),('찬란한 유산',2009),('아내의 유혹',2008),('싸인',2011),('유령',2012),('개와 늑대의 시간',2007),('달의 연인 - 보보경심 려',2016),('킬미, 힐미',2015),('낮과 밤이 다른 그녀',2024),('가족계획',2024),('나의 완벽한 비서',2025),('쾌걸 춘향',2005),('마이걸',2005),('환상의 커플',2006),('명성황후',2001),('올인',2003),('다모',2003),('토마토',1999),('별은 내 가슴에',1997),('기생충',2019),('올드보이',2003),('부산행',2016),('설국열차',2013),('살인의 추억',2003),('괴물',2006),('엽기적인 그녀',2001),('친절한 금자씨',2005),('곡성',2016),('태극기 휘날리며',2004),('공동경비구역 JSA',2000),('택시운전사',2017),('7번방의 선물',2013),('마더',2009),('헤어질 결심',2022),('장화, 홍련',2003),('아저씨',2010),('좋은 놈, 나쁜 놈, 이상한 놈',2008),('왕의 남자',2005),('신과함께-죄와 벌',2017),('신과함께-인과 연',2018),('추격자',2008),('신세계',2013),('달콤한 인생',2005),('쉬리',1999),('명량',2014),('극한직업',2019),('밀정',2016),('파묘',2024),('내 머리 속의 지우개',2004),('늑대소년',2012),('터널',2016),('도가니',2011),('황해',2010),('건축학개론',2012),('범죄도시',2017),('범죄도시 2',2022),('범죄도시 3',2023),('범죄도시 4',2024),('도둑들',2012),('해운대',2009),('최종병기 활',2011),('국제시장',2014),('암살',2015),('클래식',2003),('웰컴 투 동막골',2005),('남산의 부장들',2020),('서울의 봄',2023),('변호인',2013),('실미도',2003),('1987',2017),('내부자들',2015),('집으로...',2002),('엑시트',2019),('수상한 그녀',2014),('마녀',2018),('관상',2013),('모가디슈',2021),('써니',2011),('리틀 포레스트',2018),('미녀는 괴로워',2006),('8월의 크리스마스',1998),('공조',2017),('완벽한 타인',2018),('광해, 왕이 된 남자',2012),('전우치',2009),('과속스캔들',2008),('타짜',2006),('친구',2001),('말아톤',2005),('우리들의 행복한 시간',2006),('너는 내 운명',2005),('범죄와의 전쟁: 나쁜 놈들 전성시대',2012),('내 아내의 모든 것',2012),('검은 사제들',2015),('럭키',2016),('군함도',2017),('한산: 용의 출현',2022),('82년생 김지영',2019),('삼진그룹 영어토익반',2020),('밀수',2023),('콘크리트 유토피아',2023),('파일럿',2024),('베테랑2',2024),('하얼빈',2024),('좀비딸',2025),('봄날은 간다',2001),('동갑내기 과외하기',2003),('가문의 영광',2002),('공공의 적',2002),('접속',1997),('약속',1998),('국가대표',2009),('완득이',2011),('숨바꼭질',2013),('끝까지 간다',2014),('해적: 바다로 간 산적',2014),('히말라야',2015),('아이 캔 스피크',2017),('지금 만나러 갑니다',2018),('독전',2018),('안시성',2018),('증인',2019),('다만 악에서 구하소서',2020),('올빼미',2022),('대도시의 사랑법',2024),('박하사탕',2000),('밀양',2007)) v(t, y)
join ip_work w on w.lang = 'ko' and w.poster is not null and not _arc_skip(w.genres) and abs(w.year - v.y) <= 1
  and regexp_replace(lower(w.title), '[^가-힣a-z0-9]', '', 'g') = regexp_replace(lower(v.t), '[^가-힣a-z0-9]', '', 'g')
on conflict do nothing;

-- 나올 수 있는 작품: 고른 목록 + 넷플릭스 한국 톱10에서 3위 안, 3주 이상 머문 작품. 주연 두 명 중 빼는 배우가 있으면 뺌
create or replace view public._arc_today_works with (security_invoker = true) as
select w.key, w.title, w.year, w.poster, w.genres from ip_work w
where w.lang = 'ko' and w.poster is not null and not _arc_skip(w.genres)
  and coalesce((select p.ok from arc_pick p where p.kind = 'work' and p.ref = w.key),
    exists (select 1 from work_buzz b where b.key = w.key and b.kr_best <= 3 and b.kr_weeks >= 3))
  and not exists (select 1 from ip_cast c join people x on x.tmdb_id = c.tmdb_person where c.key = w.key and c.ord <= 1
    and (coalesce(x.blocked, false) or exists (select 1 from arc_pick p where p.kind = 'actor' and p.ref = x.id::text and not p.ok)));
revoke all on public._arc_today_works from anon, authenticated;

create or replace function public._arc_today_calc(d date) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare n int := 3; dn int := d - date '2026-01-01'; vw jsonb; va jsonb; vr jsonb; o jsonb := '[]';
begin
  -- 다 돌 때까지 같은 것이 다시 나오지 않게: 한 바퀴마다 순서를 새로 섞고 차례로 셋씩
  with p as (select *, count(*) over () c from _arc_today_works),
  s as (select i, (dn * n + i) / m.c cyc, (dn * n + i) % m.c off from generate_series(0, n - 1) i, (select max(c)::int c from p) m)
  select jsonb_agg(q.j order by q.i) into vw from (select s.i, (select jsonb_build_object('kind','work','k',p.key,'t',p.title,'y',p.year,'p',p.poster,'g',to_jsonb(p.genres[1:2])) from p order by md5(p.key || s.cyc) offset s.off limit 1) j from s) q;

  -- 배우: 위 작품 둘 이상에 주요 배역으로 나오고 리그 영입 비용 18 이상, 또는 넷 이상에 나온 한국 배우. 생일이면 맨 앞
  with u as materialized (select p.id, p.name, p.birth, p.tmdb_id, count(*) k from _arc_today_works t join ip_cast c on c.key = t.key and c.ord <= 3 join people p on p.tmdb_id = c.tmdb_person
      where p.merged_into is null and not coalesce(p.blocked, false) and p.region = 'kr' and p.died is null
        and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden')
        and not exists (select 1 from arc_pick x where x.kind = 'actor' and x.ref = p.id::text and not x.ok) group by p.id),
  p as materialized (select u.*, count(*) over () c from u where _arc_face(u.id) is not null and (u.k >= 4 or u.k >= 2 and (select f.cost from fl_price f where f.person_id = u.id order by f.round desc limit 1) >= 18)),
  s as (select i, (dn * n + i) / m.c cyc, (dn * n + i) % m.c off from generate_series(0, n - 1) i, (select max(c)::int c from p) m),
  t as (select s.i, (select p.id from p order by md5(p.id::text || s.cyc) offset s.off limit 1) id from s
        union all select -1, p.id from p where to_char(p.birth,'MM-DD') = to_char(d,'MM-DD')),
  f as (select id, min(i) i from t group by id order by 2, 1 limit n)
  select jsonb_agg(jsonb_build_object('kind','actor','id',p.id,'n',p.name,'p',_arc_face(p.id),'bd',coalesce(to_char(p.birth,'MM-DD') = to_char(d,'MM-DD'), false),
    'w', (select jsonb_agg(q.title) from (select w.title from ip_cast c join _arc_today_works w on w.key = c.key where c.tmdb_person = p.tmdb_id and c.ord <= 3 order by md5(w.key || d::text) limit 3) q)) order by f.i, p.id) into va
  from f join p on p.id = f.id;

  -- 배역: 위 작품의 주요 배역 중 배역 요약이 있는 것
  with p as materialized (select v.id, count(*) over () c from _arc_role_v v join _arc_today_works t on t.key = v.wkey join role_card rc on rc.role_id = v.id and rc.card->>'summary' is not null
      join people x on x.id = v.orig_pid join ip_cast c on c.key = v.wkey and c.tmdb_person = x.tmdb_id and c.ord <= 3
      where _arc_face(v.orig_pid) is not null and not exists (select 1 from arc_pick k where k.kind = 'actor' and k.ref = v.orig_pid::text and not k.ok)),
  s as (select i, (dn * n + i) / m.c cyc, (dn * n + i) % m.c off from generate_series(0, n - 1) i, (select max(c)::int c from p) m),
  t as (select s.i, (select p.id from p order by md5(p.id::text || s.cyc) offset s.off limit 1) id from s)
  select jsonb_agg(_arc_role_j(v) || jsonb_build_object('kind','role','sum',rc.card->>'summary','tags',rc.card->'tags') order by t.i) into vr
  from t join _arc_role_v v on v.id = t.id join role_card rc on rc.role_id = v.id;

  for i in 0..n - 1 loop
    if vw->i is not null then o := o || jsonb_build_array(vw->i); end if;
    if va->i is not null then o := o || jsonb_build_array(va->i); end if;
    if vr->i is not null then o := o || jsonb_build_array(vr->i); end if;
  end loop;
  return o;
end $$;

-- 하루 한 번 미리 계산(한국 자정 전). 오늘 것이 없으면 그 자리에서 계산
create or replace function public.arc_today_refresh() returns void language sql security definer set search_path to 'public' as $$
  insert into arc_cache(k, v, at) select 'today:' || x, _arc_today_calc(x), now() from (select (now() at time zone 'Asia/Seoul')::date + i x from generate_series(0, 1) i) z
    on conflict (k) do update set v = excluded.v, at = excluded.at;
  delete from arc_cache where k like 'today:%' and k < 'today:' || ((now() at time zone 'Asia/Seoul')::date - 1) $$;

create or replace function public.arc_today_list() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce((select v from arc_cache where k = 'today:' || (now() at time zone 'Asia/Seoul')::date), _arc_today_calc((now() at time zone 'Asia/Seoul')::date)) $$;

-- 옛 화면(이미 열려 있는 탭)은 한 장만 받음
create or replace function public.arc_today() returns jsonb language sql stable security definer set search_path to 'public' as $$ select arc_today_list()->0 $$;

revoke all on function public._arc_today_calc(date), public.arc_today_refresh() from public, anon, authenticated;
revoke all on function public.arc_today_list() from public;
grant execute on function public.arc_today_list() to anon, authenticated, service_role;

select arc_today_refresh();
select cron.schedule('dc-arc-today', '37 14 * * *', 'select public.arc_today_refresh()');

-- 시험 삼아 만들었다가 쓰지 않기로 한 것(위키백과 언어 수는 해외 영화제 작품이 앞으로 와서 국내 인지도와 달랐음)
drop function if exists public.work_fame_fetch(int), public.work_fame_collect();
drop table if exists public.work_fame, public.work_fame_req;
