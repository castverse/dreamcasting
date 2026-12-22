-- 이름이 같은 배우 구분(12/22 David 승인). 사진, 링크, 캐시가 이름으로 묶여 있어 이름이 같으면 섞였음
-- 같은 이름 중 한 명은 이름 그대로, 나머지는 "이름 (대표작)"을 이름으로 씀. 생년과 나이는 화면 규칙에 따라 쓰지 않음. 원래 이름은 aliases에 남아 그 이름으로 찾으면 모두 나옴
-- 되돌리기: down 파일(name_tags 기준). 직전 백업 backup.people, candidates, cast_pool, ip_cast
set lock_timeout = '5s';

create table if not exists public.name_tags(person_id bigint primary key references public.people(id) on delete cascade, base text not null, label text not null, at timestamptz not null default now());
alter table public.name_tags enable row level security;
revoke all on public.name_tags from anon, authenticated;

-- 사진과 TMDB 번호를 이름별로 고정(이름 검색이 다른 동명이인 사진을 집어 오지 않게). 사람이 고른 사진(actor_meta)이 있으면 그것을 둠
create or replace function public.people_photo_pin(p_id bigint, p_path text) returns void language plpgsql security definer set search_path to 'public' as $$
declare n text; t int;
begin
  select name, tmdb_id into n, t from people where id = p_id;
  if n is null or t is null then return; end if;
  insert into tmdb_cache(k, url, updated_at) values ('pid:' || n, t::text, '2099-01-01') on conflict (k) do update set url = excluded.url, updated_at = excluded.updated_at;
  if exists (select 1 from actor_meta a where a.name = n and a.tmdb_id = t and a.photo is not null) then return; end if;
  insert into tmdb_cache(k, url, updated_at) values ('p:' || n, case when coalesce(p_path, '') = '' then '' else 'https://image.tmdb.org/t/p/w342' || p_path end, '2099-01-01')
    on conflict (k) do update set url = excluded.url, updated_at = excluded.updated_at;
end $$;

create or replace function public.people_tag(p_id bigint, p_label text) returns text language plpgsql security definer set search_path to 'public' as $$
declare p people; n text; l text := btrim(regexp_replace(coalesce(p_label, ''), '[()]', '', 'g'));
begin
  select * into p from people where id = p_id and merged_into is null;
  if p.id is null or l = '' or p.name ~ '\(' then raise exception '이름을 나눌 수 없어요 %', p_id; end if;
  n := p.name || ' (' || l || ')';
  if exists (select 1 from people where name = n) then raise exception '이미 있는 이름 %', n; end if;
  insert into name_tags(person_id, base, label) values (p.id, p.name, l) on conflict (person_id) do update set base = excluded.base, label = excluded.label, at = now();
  update people set name = n, aliases = (select array_agg(distinct a) from unnest(coalesce(p.aliases, '{}') || p.name) a), updated_at = now() where id = p.id;
  update candidates set name = n where person_id = p.id and name = p.name;
  update cast_pool set name = n where name = p.name and (person_id = p.id or tmdb_id = p.tmdb_id);
  update ip_cast set name = n where tmdb_person = p.tmdb_id and name = p.name;
  update roles set orig = n where orig_pid = p.id and orig = p.name;
  update actor_meta set name = n where name = p.name and tmdb_id = p.tmdb_id;
  delete from tmdb_cache where k in ('p:' || n, 'pid:' || n, 'orig:' || n);
  return n;
end $$;
revoke all on function public.people_photo_pin(bigint, text), public.people_tag(bigint, text) from public, anon, authenticated;

-- 예전에 이름만 보고 에이핑크 김남주와 합쳐졌던 배우 김남주를 다시 나눔(생일과 위키데이터 번호가 다름)
update people set merged_into = null, tmdb_id = 1036295, pop = 0.8057, acted = true, kinds = array['actor'], srcs = array['wikidata', 'tmdb'], updated_at = now() where id = 1987 and merged_into = 2361;
update cast_pool set person_id = 1987, tmdb_id = 1036295, pop = 0.8057, kind = 'actor' where id = 1236 and person_id = 2361 and tmdb_id is null;

select people_tag(v.i, v.l) from (values (190, '리바운드'), (1474, '염력'), (290, '그 시절, 우리가 좋아했던 소녀'), (456, '추격자'), (878, '킹더랜드'), (571, '모두의 거짓말'), (996, '아는 형님'), (575, '김비서가 왜 그럴까'), (6376, '로망스'), (593, '모래시계'), (855, '꽃보다 남자'), (557, '모범형사'), (925, '범죄도시 4'), (286, '신세계'), (2896, '완득이'), (783, '좋아하면 울리는'), (941, '감시자들'), (877, '친절한 금자씨'), (914, '스캔들'), (5625, '매트릭스'), (4367, '흑사회'), (1691, '조립식 가족'), (182, '가족계획'), (5649, '공창'), (291, '그 시절, 우리가 좋아했던 소녀'), (212, '도굴왕'), (1653, '휴민트'), (1608, '쌍갑포차'), (74, '검법남녀'), (65, '맛있는 비행'), (661, '왕의 남자'), (554, '빈집'), (2174, 'AOA'), (585, 'NCT'), (1617, '버닝'), (1515, '가능한 사랑'), (3867, '시월애'), (320, '박쥐'), (4583, '봉신연의'), (781, '지구를 지켜라!'), (6079, '구마진군'), (8514, '프리퀀시'), (4920, '묵우운간'), (4899, '구중자'), (8615, '킬러들의 수다'), (6397, '내 사랑 왕가흔'), (5235, '서권일몽'), (4667, '사장낭만'), (5644, '秀才愛上兵'), (3954, '음식남녀'), (2361, '에이핑크'), (737, '힘쎈여자 도봉순')) v(i, l) join people p on p.id = v.i where p.name !~ '\(';

insert into people(tmdb_id, name, name_en, gender, pop, region, acted, kinds, birth, pob, srcs) values
  (592257, '이유리', 'Lee Yu-ri', 1, 0.9261, 'kr', true, array['actor'], '1980-01-28', 'Seoul, South Korea', array['tmdb']),
  (64456, '김지수', 'Kim Ji-soo', 1, 1.4005, 'kr', true, array['actor'], '1972-10-24', 'Jeongseon, Gangwon, South Korea', array['tmdb'])
  on conflict (tmdb_id) do nothing;
insert into arc_ppl_seen(tmdb_id, why, person_id, prev) select p.tmdb_id, 'new', p.id, jsonb_build_object('how', 'name_tags') from people p where p.tmdb_id in (592257, 64456, 1036295)
  on conflict (tmdb_id) do update set why = excluded.why, person_id = excluded.person_id, prev = excluded.prev, at = now();

select people_photo_pin(p.id, v.f) from (values (68903, '/hKF1uh0iEfuZlBE79CXPw415qyn.jpg'), (69080, '/ubEiUU1qZrURs3JLQcKb3VQDhZd.jpg'), (70336, '/v5lzKZjvNrbgYnr3vw8cKZVNyTA.jpg'), (96484, '/ipBYiyEfFrffCoTpoSiEChHDwz4.jpg'), (567621, '/22UubY9EHcXVyVFq0MUvuvEyioI.jpg'), (945428, '/1qTItiktKLOBRX00xIqx8GO0TXk.jpg'), (1029185, '/yJoKxOiL1euHkvKRXn2L6rEAckC.jpg'), (1113060, '/qWfiZhhJaXo0fegGPlChelFkoN6.jpg'), (1246228, '/eiG8O5YQhQIEOM15ahQn8HSyc6K.jpg'), (1256251, '/iG7ygQ6k7hqbs3b2iMgOjVkuMsN.jpg'), (1257600, '/8aDGLz92eaTcz6y31IeKmKNSAV8.jpg'), (1335802, '/yBv7w9KSGxi0nwHSo1lyhmjoIQ7.jpg'), (1349366, '/ztsvxMaSc10UsfvDdbRtxaKgWt8.jpg'), (1350130, '/qLBMxR8GF0kPv37mIHyJoUrmdFk.jpg'), (1384687, '/pvjLDRzf6yysj0djCzWdO051yrD.jpg'), (1421009, '/f0O90cm6qFi8PvBKYuD2ugRLNlD.jpg'), (1454805, '/lLI3jc288AfCphhNyo8gFsery2V.jpg'), (1547202, '/ia65Ubsj6yVLoRNuPmdCQvf7nE7.jpg'), (1619435, '/hSv3ihM8sK6aGPirXq6j758m05P.jpg'), (1630811, '/rXuAZ7PLorLTSHVUNXCQFElJxcp.jpg'), (1649660, '/rqZqidHgyE8Y6JVxPawWC30VXfx.jpg'), (1681683, '/hHTEJDmariFtfJHtENZVRyXAFvm.jpg'), (1891352, '/eKD0YL9E72a3JCECIL9ipVTTQvw.jpg'), (1895368, '/lSYW6KYaFu3E4SRT4xZ6RNPOSkQ.jpg'), (2097349, '/hxEW2G2ZurV3UKbaQvTkVVIJwxU.jpg'), (2369771, '/eJWjsLN3VrxdMjnd7qhbAghPhVo.jpg'), (2378978, '/5JUoEXIzVgHWEIgpW0GdQt68w4k.jpg'), (3018578, '/1tLlE3mIEOq9nuytYIoponIwwSU.jpg'), (3038411, '/a1lhJxxIBlJL7roIDY4dOEoRMML.jpg'), (3244773, '/diEPTDk0ngXGje4RGmoMaCd0TWe.jpg'), (3339722, '/9vPE4zx2hmaJEplLH6j9mrSdc70.jpg'), (3339727, '/rxfA1oXUMLInmfgN4ORkgcgWgt1.jpg'), (3516395, '/fNqO7k5i2K007s7eZ8UxAtgKUcW.jpg'), (3643841, '/yroLxyelxGjmw0c6igUCNekaEW0.jpg'), (4114503, '/zooRFNE9rA6NesL7Tnc3qPhhuUv.jpg'), (4470019, '/jw54VqVrIwWkJpWKJSvWFyIvDO9.jpg'), (4854585, '/1McO3gCMU70FGvukSy7ewesOUKx.jpg'), (4854586, '/z7IqSVElZqVy6wjT2A3jJFNCmF5.jpg'), (5235257, '/oZ3AhhB6UCw3A8MBaja7xL052nA.jpg'), (5944526, '/6QLQIysqTEXbBcyEOyZmpxfTQEA.jpg'), (17122, '/AdtX7KBdMXcChFO2t4DOGVEzMfG.jpg'), (83634, '/nfFHGduBwyaqpwwCgtwBUbhPVDF.jpg'), (119461, '/1mR4cFQn3dhVR6Ka7HWQ8HoAMH6.jpg'), (127720, '/pU8iBcZHhuc4kQe6HHZVcommefG.jpg'), (128026, '/3IlDYUAzLu9KozU6mjn6WTjJUsy.jpg'), (544790, '/3LMCJlrifOO1Me47sjeQ3xAu22o.jpg'), (547972, '/2JuT2FEDW3bvvgRYByS4Gh1Zkkj.jpg'), (566372, '/bgZrYipsty7yTMHEy4cmVmfWJzQ.jpg'), (573792, '/hqP15lbCyyGZYDqNJSvrtfPlAkd.jpg'), (939133, '/vU5h0gFAjevSKURZ9ZWImn1Zhmi.jpg'), (1106514, '/4JJTsyrM9lc25oxKviuOWC84PyP.jpg'), (1124479, '/i5HmVH8lKvhDzBrE646qXp1xcpQ.jpg'), (1183808, '/vGJ0Jox8VCKpX4e6COT6KPYYeHJ.jpg'), (1254630, '/hf3Yt9m9SE8I8uaoefDaYdBxwqh.jpg'), (1255392, '/66UoDVZcRVxDCMRyvO6kP7FBN9e.jpg'), (1256497, '/agT8nCtXN1dalLgMPmceOeOFttr.jpg'), (1352930, '/9aFsdy8tAZkoP33qG8CH6y3lafP.jpg'), (1493885, '/lIWG7r9PG1qjezy8yGZI8vurODP.jpg'), (1501120, '/pvNgh5koYxNG9NQcSa60XNzoFgE.jpg'), (1528090, '/pJ5qOYzapFDqyeA774vj5wuWc39.jpg'), (1544092, '/fJeCtQ5FvKSzPpUkyi0rVNmQRjL.jpg'), (1554866, '/iiY8UUU93EjutlfRrTZTPm566d6.jpg'), (1646206, '/8NHVBNi1Jb7f0RujRLtjD2i05tc.jpg'), (1744361, '/7LlUeXjot9QCfjBgvW2XjIJbEcz.jpg'), (1901640, '/liwMbUByO6gQ0qykopRlwzCnxdp.jpg'), (1904058, '/zH8kiGox6n3FD82MKEhUq79X6gj.jpg'), (2133920, '/b7kvHcvwEgnHAqgCxf79raVlbvP.jpg'), (2204431, '/uLDzC6IRQiTdyhyGxC91exkMtrP.jpg'), (2361037, '/q9oscZd6qgkOSmxWWS2zeKK3QTL.jpg'), (2576414, '/naJd4z14jNWZeqXDaQbReXwNZWw.jpg'), (2817919, '/n6iYS8tZ1sz591SzVShFnWcBmXh.jpg'), (2943957, '/jDvqLKqJ80rloy2dFYaHVxuVZtS.jpg'), (2950048, '/q83RLr8xtQ28Fem6PkVp6UtiMgT.jpg'), (3006559, '/uMpZRoXQLb7MWYUClAs8PKaVU0w.jpg'), (3044436, '/tBpjurRC7xiYwV3tMScLnE0NDiN.jpg'), (3091891, '/3RLTO3LClwhmCeoL0DTjzdmyVT0.jpg'), (3711571, '/imIEHfalj7qKKkHHR2ktmOsZtcn.jpg'), (4621564, '/qMTdWNBc5pzPyMDp7SMr6g8YzX2.jpg'), (6498027, '/TA1EHHc2ClLATVZbpxrgY29hCE.jpg'), (26784, '/fyRGlzi1fF20d37ryTQx8aK6k49.jpg'), (52908, '/1bxUqslOLipmTgsg7lcHHN6pPf1.jpg'), (64456, '/zw95mgurRNWycBcnVt56PfP8lcW.jpg'), (65262, '/1bxzsTu6afz7F75yksrZZW9UigX.jpg'), (65938, '/wYuY8Ham7d4OjuGJlkCt65DzekU.jpg'), (90350, '/5pY3RX9p2tV1XXyLtkAkDRPnGBG.jpg'), (118692, '/e4JeuvAPIRTiEPkk4vR6NarFlD2.jpg'), (132180, '/6RBiKyGLczeCrgnu1tfw5URRvEg.jpg'), (229031, '/b1rEqHlkyHwRtockTE7WQNLyu9t.jpg'), (592257, '/i3Xh6ZJ3FT1Qk0moqBCDJnt5LMj.jpg'), (1036295, '/pZoqHRXFNFkr6HIGriqtXl2eeKN.jpg'), (1135779, '/jASQhIe4XKYmpvcHqYmbrKGsuSN.jpg'), (1254435, '/yj7ANtdAQFg7iwmkXPSgKFKr9QM.jpg'), (2040132, '/3reZJbOH8VT2A0xzRSJNp8sM6rv.jpg'), (2098662, '/fTLpXn6LbNIv4A8f7JpLsVDugvG.jpg'), (2117360, '/egMmX5YaltrE86tH6ywukCWoeqS.jpg'), (2275122, '/qIUhxYuTIHt904LsNbidACmxLgM.jpg'), (3796654, '/7Jp91gvWgf7vGsxvmdgXShNUQfT.jpg'),
  (3663486,'/rD8WfDGx7uGreG8aIgJ3JV6HHOQ.jpg'),(1540248,'/dJQ4pDfWWgTla5JlN4IIUolI6q2.jpg'),(6508727,'/gZ0jwtoiKgNX22zwDrpFiucZF7j.jpg'),(2843676,'/kgYZH6dABNaS57IQDFtwUEfXRRT.jpg'),(2488717,'/tUGErS9LdT7bPEibgEfI7H7B7r5.jpg'),(4057658,'/ohobXzsyxyQSRNzmPANOzNIG8jF.jpg'),(1044801,'/l7PPLQqAKOZTYzsbXjEuoXKtvqK.jpg'),(1276894,'/y0iz0efsDWw2Ih61etKVBw4KZFk.jpg'),(1481009,'/tECPuVV9ILukGNpLd29PUsfomv2.jpg'),(3964798,'/kEb3joHOS49phhzINrMYVbxcQ0M.jpg'),(1257630,'/levzPA6vtl5fDzkzeHq89Mf8pe6.jpg'),(5338901,'/uble6yQSnkZ3WL1A0EviTAls1sW.jpg'),(1896591,'/8EUaizIrUbiZ9IACMDgBD7xKYcz.jpg'),(3125663,'/3KZib5M7xdX2FtyX7QO9oiAYvEp.jpg'),(3663485,'/yo78UWXV2s0eaVdSgeovlN98qMx.jpg')) v(t, f) join people p on p.tmdb_id = v.t where p.merged_into is null;
