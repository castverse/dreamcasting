-- 영문으로만 적혀 있던 한국 배우를 한글 이름으로(12/22 David). 한글 이름은 TMDB 별칭이나 위키데이터 이름표에서 확인한 것만
-- 되돌리기: down 파일. 바꾸기 전 이름은 people.aliases에도 남음
set lock_timeout = '5s';

create table if not exists public.people_ko_fix(person_id bigint primary key, old_name text not null, new_name text not null, src text, at timestamptz not null default now());
alter table public.people_ko_fix enable row level security;
revoke all on public.people_ko_fix from anon, authenticated; -- 서버 전용

with v(t, n, src) as (values
  (1252318, '아이유', 'tmdb+wikidata'), (3663486, '박진성', 'tmdb+wikidata'), (2966749, '오지율', 'tmdb+wikidata'), (1540248, '김유빈', 'tmdb+wikidata'),
  (6508727, '권이수', 'tmdb'), (2843676, '김환', 'tmdb'), (2488717, '김소라', 'tmdb+wikidata'), (4057658, '김원식', 'tmdb+wikidata'),
  (1044801, '한주영', 'tmdb'), (1276894, '박시우', 'tmdb+wikidata'), (1481009, '추수현', 'tmdb+wikidata'), (3964798, '김수형', 'tmdb+wikidata'),
  (1257630, '한혜린', 'tmdb+wikidata'), (4043549, '임채헌', 'tmdb'), (5338901, '김주은', 'tmdb'), (1896591, '김가현', 'wikidata'),
  (3125663, '엄유신', 'hancinema'), (3663485, '이상호', 'wikipedia'))
insert into people_ko_fix(person_id, old_name, new_name, src)
  select p.id, p.name, v.n, v.src from v join people p on p.tmdb_id = v.t where p.merged_into is null and p.name !~ '[가-힣]' on conflict do nothing;

update people p set name = f.new_name, updated_at = now(),
  aliases = (select array_agg(distinct a) from unnest(coalesce(p.aliases, '{}') || f.old_name) a where btrim(a) <> '' and a <> f.new_name)
  from people_ko_fix f where p.id = f.person_id and p.name = f.old_name;
update ip_cast c set name = f.new_name from people_ko_fix f join people p on p.id = f.person_id where c.tmdb_person = p.tmdb_id and c.name = f.old_name;
update cast_pool c set name = f.new_name from people_ko_fix f join people p on p.id = f.person_id where c.tmdb_id = p.tmdb_id and c.name = f.old_name;
update roles r set orig = f.new_name from people_ko_fix f where r.orig_pid = f.person_id and r.orig = f.old_name;

-- 같은 사람이 두 줄이던 아이유, 엄유신을 합침(생일이나 대장금 출연으로 확인)
do $$
declare k people; d people;
begin
  for k in select * from people where tmdb_id in (1252318, 3125663) and merged_into is null loop
    select * into d from people where name = k.name and id <> k.id and tmdb_id is null and merged_into is null and (birth = k.birth or k.birth is null) and region = 'kr';
    if d.id is not null then
      perform people_merge(k.id, d.id);
      update people set birth = coalesce(birth, d.birth), kinds = (select array_agg(distinct x) from unnest(coalesce(k.kinds, '{}') || coalesce(d.kinds, '{}')) x) where id = k.id;
    end if;
  end loop;
end $$;

-- 자모가 풀려 저장된 한글 이름(맥에서 적은 글자)을 붙임. ㄱ~ㅎ 분류와 이름 찾기에서 빠지던 원인
update people set name = normalize(name, nfc) where name is not nfc normalized;
update ip_cast set name = normalize(name, nfc) where name is not nfc normalized;
update cast_pool set name = normalize(name, nfc) where name is not nfc normalized;

create or replace function public._ko_surname_ok(p_ko text, p_en text) returns boolean language sql immutable set search_path to 'public' as $$
  select exists (select 1 from (values ('김','k(i|y)m|gim'),('이','lee|yi|i|rhee|ri|li'),('박','p(a|ar)k|bak|pak'),('최','choi|choe|chwe'),('정','jung|jeong|chung|cheong|joung'),
    ('강','kang|gang'),('조','cho|jo|joe'),('윤','yoon|yun|youn'),('장','jang|chang'),('임','lim|im|yim|rim'),('한','hahn|han'),('오','oh|o'),('서','seo|suh|so'),('신','shin|sin'),
    ('권','kwon|gwon'),('황','hwang'),('안','ahn|an'),('송','song'),('류','ryu|yoo|yu|ryoo'),('유','yoo|yu|you|ryu'),('전','jeon|jun|chun|jean'),('홍','hong'),('고','ko|go|koh'),('문','moon|mun'),
    ('양','yang'),('손','son|sohn'),('배','bae|pae'),('백','baek|paik|baik|back'),('허','heo|hur|huh'),('남','nam'),('심','shim|sim'),('노','noh|roh|no'),('하','ha|hah'),('곽','kwak|gwak'),
    ('성','sung|seong'),('차','cha'),('주','joo|ju|chu'),('우','woo|wu|u'),('구','koo|ku|gu|goo'),('민','min'),('진','jin|chin'),('지','ji|jee'),('엄','um|eom|uhm|eum'),('채','chae'),('원','won'),
    ('천','chun|cheon'),('방','bang'),('공','kong|gong'),('현','hyun|hyeon'),('변','byun|byeon'),('추','choo|chu'),('도','do|doh'),('소','so'),('석','suk|seok'),('선','sun|seon'),('설','seol|sul'),
    ('마','ma'),('길','gil|kil'),('연','yeon|yun'),('위','wi|wee'),('표','pyo'),('명','myung|myeong'),('기','ki|gi'),('반','ban'),('라','ra|la'),('나','na|ra'),('맹','maeng'),('육','yook'),
    ('인','in'),('여','yeo|yuh'),('탁','tak'),('봉','bong'),('금','keum|geum'),('은','eun'),('예','ye'),('제','je'),('모','mo'),('편','pyeon|pyun'),('용','yong'),('옥','ok'),('국','kook|guk'),('어','eo|uh')) v(k, r)
    where v.k = left(p_ko, 1) and p_en ~* ('(^|[ -])(' || v.r || ')($|[ -])'))
$$;
revoke all on function public._ko_surname_ok(text, text) from public, anon, authenticated;

-- 앞으로 들어오는 배우: 자모를 붙이고, 영문 이름의 한국 배우는 확인된 한글 별칭이 하나뿐이고 같은 이름이 없을 때 그 이름으로
create or replace function public._people_ko_name() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare a text[]; o text;
begin
  new.name := btrim(normalize(new.name, nfc));
  if new.region = 'kr' and new.merged_into is null and new.name ~ '^[A-Za-z][A-Za-z.''-]* [A-Za-z .''-]+$' then
    select array_agg(distinct x) into a from (select btrim(normalize(y, nfc)) x from unnest(coalesce(new.aliases, '{}')) y) q where x ~ '^[가-힣]{2,4}$';
    -- 별칭이 다른 사람 이름으로 잘못 적힌 경우를 거름(Jeon Mi-ra의 별칭이 정미라): 성의 로마자가 이름에 있어야 함
    if cardinality(a) = 1 and _ko_surname_ok(a[1], new.name) and not exists (select 1 from people p where p.id is distinct from new.id and p.merged_into is null and (cs_norm(p.name) = cs_norm(a[1]) or p.aliases @> a)) then
      o := new.name; new.name := a[1];
      new.aliases := (select array_agg(distinct x) from unnest(new.aliases || o) x where x <> a[1]);
    end if;
  end if;
  return new;
end $$;
revoke all on function public._people_ko_name() from public, anon, authenticated;
drop trigger if exists people_ko_name on public.people;
create trigger people_ko_name before insert or update of name, aliases, region on public.people for each row execute function _people_ko_name();

-- 매달 갱신: 자모가 풀린 이름을 "한글 이름 없음"으로 보고 빼던 것을 고침(서버의 지금 정의에서 한 곳만 바꿈)
do $$
declare s text := pg_get_functiondef('public.arc_ppl_put'::regproc); a text := 'nm := btrim(coalesce(r.name, ''''))'; b text := 'nm := btrim(normalize(coalesce(r.name, ''''), nfc))';
begin
  if strpos(s, a) = 0 then raise exception 'arc_ppl_put changed'; end if;
  execute replace(s, a, b);
end $$;
-- 그 때문에 빠졌던 사람을 다음 실행에서 다시 보게
update arc_ppl_seen set at = now() - interval '200 days' where why = 'name' and prev->>'name' is not nfc normalized;
