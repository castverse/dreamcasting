-- 외국 배우 이름이 한글로만 나오던 곳(12/23 David). 원칙과 점검 방법은 docs/rules/2026-12-23-name-original.md
-- 1) 후보와 원작 출연진에 적힌 철자가 배우 사전과 다른 사람: 별칭으로 같은 사람에 잇기
create or replace function pg_temp.add_alias(t bigint, a text) returns void language sql as $$
  update people set aliases = coalesce(aliases, '{}') || a where tmdb_id = t and merged_into is null and not (coalesce(aliases, '{}') @> array[a]) $$;
select pg_temp.add_alias(t, a) from (values (1100::bigint, '아놀드 슈왈츠제네거'), (2034418, '제이컵 엘로디'), (1907002, '찰스 멜턴'), (82093, '대니얼 헤니'), (14702, '캐시 모리아티'), (13242, '폴 지아매티')) v(t, a);
update people set aliases = coalesce(aliases, '{}') || '아리아나 디보스'::text where qid = 'Q27733932' and merged_into is null and not (coalesce(aliases, '{}') @> array['아리아나 디보스']);
-- 후보는 배우 사전의 이름으로(같은 배역에 그 사람이 이미 있으면 그대로)
update candidates c set person_id = p.id, name = p.name from people p
 where c.person_id is null and p.merged_into is null and p.tmdb_id in (1100, 2034418, 1907002, 82093) and p.aliases @> array[c.name]
   and not exists (select 1 from candidates x where x.role_id = c.role_id and x.id <> c.id and (x.person_id = p.id or x.name = p.name));

do $$ begin
  if (select count(*) from net._http_response where id between 13672 and 13676 and status_code = 200 and content like '%wikidata.org/entity/%') <> 5 then raise exception '위키데이터 조회 결과가 없음: 다시 조회한 뒤 적용'; end if;
end $$;
-- 2) 영문 이름 칸이 빈 외국 사람: 위키데이터 영문 이름표(요청 13672~13676은 적용 직전에 보낸 pg_net 조회)
with r as (select jsonb_array_elements(content::jsonb #> '{results,bindings}') b from net._http_response where id between 13672 and 13676 and status_code = 200),
w as (select distinct replace(b #>> '{i,value}', 'http://www.wikidata.org/entity/', '') qid, b #>> '{e,value}' e from r)
update people p set name_en = w.e from w
 where p.qid = w.qid and p.merged_into is null and p.tmdb_id is null and p.name_en is null and p.region is distinct from 'kr' and w.e ~ '^[A-Za-z0-9"]' and w.e <> p.name and p.qid not in ('Q228792', 'Q272031');
-- 위키데이터 이름표나 연결이 틀린 두 사람
update people p set name_en = v.e from (values ('Q228792','디애나 애그런','Dianna Agron'),('Q272031','메그 화이트','Meg White')) v(q, n, e) where p.qid = v.q and p.name = v.n and p.merged_into is null and p.name_en is null;
-- 위키데이터에 영문 이름표가 따로 없는 사람(모든 언어 공통 이름표)
update people p set name_en = v.e from (values ('Q190094','Allen Iverson'),('Q206032','Gucci Mane'),('Q294449','Lil Jon'),('Q622308','Damian Lillard'),('Q213538','Flo Rida'),('Q218992','Nelly'),('Q299138','Kid Cudi'),('Q3445057','Future'),('Q1450','Bruno Mars'),('Q6060','50 Cent'),('Q14313','Pharrell Williams'),('Q19004','Skrillex'),('Q19848','Lady Gaga'),('Q36153','Beyoncé'),('Q15615','Lil Wayne'),('Q32849','Akon'),('Q47899','Paris Hilton'),('Q59185','Busta Rhymes'),('Q117139','Wiz Khalifa'),('Q121507','Alicia Keys'),('Q128799','Ricky Martin'),('Q127362','Chief Keef'),('Q155079','Missy Elliott'),('Q155700','Chris Brown'),('Q158175','Kid Rock'),('Q161877','Ashanti'),('Q167635','Tyler, the Creator'),('Q169452','Shaquille O''Neal'),('Q179257','Timbaland'),('Q191719','Zooey Deschanel'),('Q272915','Ciara Bravo'),('Q216934','Sean Kingston'),('Q228909','Mary J. Blige'),('Q228968','Fiona Apple'),('Q357645','Frank Ocean'),('Q358087','Tyga'),('Q425821','Mark Ronson'),('Q319502','Sufjan Stevens'),('Q231286','Emmylou Harris'),('Q51120673','Doja Cat'),('Q110281146','Chappell Roan')) v(q, e)
 where p.qid = v.q and p.merged_into is null and p.name_en is null;
-- 영문 칸에 한글이 들어 있던 여섯 명
update people p set name_en = v.e from (values (56734::bigint,'Chloë Grace Moretz'),(1222992,'Eiza González'),(8691,'Zoe Saldaña'),(18999,'J.K. Simmons'),(8785,'Ciarán Hinds'),(1190668,'Timothée Chalamet')) v(t, e)
 where p.tmdb_id = v.t and p.merged_into is null and p.name_en ~ '[가-힣]';

-- 3) 영어 이름으로 활동하는 한국계 배우: 영문 먼저, 도감에서도 A~Z(src hand는 나라가 kr이어도 영문 이름을 씀)
insert into arc_en_name(person_id, en, src) select p.id, v.e, 'hand' from (values (215055::bigint,'Steven Yeun'),(68842,'John Cho'),(61697,'Sung Kang'),(10883,'Rick Yune'),(82093,'Daniel Henney'),(145360,'David McInnis')) v(t, e) join people p on p.tmdb_id = v.t and p.merged_into is null
 on conflict (person_id) do update set en = excluded.en, src = 'hand', at = now();
update actor_meta set disp = 'Steven Yeun (스티븐 연)', lang = 'en' where name = '스티븐 연';
-- 한국 이름으로 활동하는 이필립은 한국 배우로
update people set region = 'kr' where tmdb_id = 2054524 and region is null and merged_into is null;

-- 4) 배우 사전에 없고 번역 이름으로도 찾히지 않는 원작 출연진과 후보: 원어 이름을 고정해 둠
insert into tmdb_cache(k, url, updated_at) select 'orig:' || v.n, jsonb_build_object('o', v.o, 'p', null, 'id', v.id)::text, '2099-01-01' from (values
  ('앨버트 피니','Albert Finney',null::bigint),('조시 플리터','Josh Flitter',null),('서맨사 콜리','Samantha Colley',null),('고니시 료세이','小西遼生',null),('고바야시 아야코','小林綾子',null),('사토 야스에','佐藤康恵',null),('이즈미 핀코','泉ピン子',null),('다니엘라 피네다','Daniella Pineda',null),('쿠보타 마사타카','窪田正孝',1087773),
  ('증려','曾黎',2308991),('장묘이','张淼怡',3372607),('장약남','章若楠',2174697),('진곤','陈坤',109809),('진흠해','陈鑫海',3989428),('천두링','陈都灵',1476992),('정업성','郑业成',1683307),('조미','赵薇',77304),('이토 시로','伊東四朗',null)) v(n, o, id)
 on conflict (k) do update set url = excluded.url, updated_at = excluded.updated_at;
-- 한글 검색의 첫 사람으로 잘못 찾은 기록도 비움(TMDB 번호 없이 영문 이름만 있는 사람)
delete from tmdb_cache t using people p where t.k = 'orig:' || p.name and p.merged_into is null and p.tmdb_id is null and p.name_en is not null and p.region is distinct from 'kr' and t.updated_at < '2090-01-01';
-- 예전에 "못 찾음"으로 남은 기록을 비워 다시 찾게 함(찾은 기록은 그대로)
delete from tmdb_cache t using people p where t.k = 'orig:' || p.name and p.merged_into is null and t.url like '{"o":null%'
  and (p.region is distinct from 'kr' or exists (select 1 from arc_en_name a where a.person_id = p.id and a.src = 'hand'));
delete from tmdb_cache where url like '{"o":null%' and k in ('orig:아놀드 슈왈츠제네거','orig:제이컵 엘로디','orig:찰스 멜턴','orig:대니얼 헤니','orig:아리아나 디보스','orig:캐시 모리아티','orig:폴 지아매티','orig:논','orig:미무라');
-- 후보 풀에 일본어 이름이 있는데 로마자로 나오던 배우
delete from tmdb_cache t using cast_pool c where t.k = 'orig:' || c.name and c.region = 'jp' and c.name_en ~ '[぀-ヿ一-鿿]' and c.name_en !~ '[가-힣]' and t.url ~ '^\{"o":"[A-Za-z]'
  and not exists (select 1 from people p where p.name = c.name and p.merged_into is null);
select arc_meta_refresh();
