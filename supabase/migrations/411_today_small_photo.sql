-- 오늘의 도감에서 큰 화면에 흐린 사진 빼기(12/22 David "너무 저품질"). TMDB 원본 폭이 500px 안 되는 배우, 배역 사진 목록과 _arc_today_calc 조건 두 줄
-- TMDB는 작은 원본도 달라는 크기로 늘려서 주므로 화면에서는 가려낼 수 없음. 목록은 12/22에 오늘의 도감 후보 사진 592장의 원본을 재서 만듦(앞 다섯 글자로 찾아 넣음)
create table if not exists public.arc_img_small(path text primary key, at timestamptz not null default now());
alter table public.arc_img_small enable row level security;
revoke all on public.arc_img_small from anon, authenticated;
insert into arc_img_small(path) select distinct c.profile from _arc_today_works t join ip_cast c on c.key = t.key and c.ord <= 3
 where substr(c.profile, 2, 5) = any(string_to_array('1OOGG 1WSbs 1mN2u 1udSV 217cV 2Bfcj 2abcJ 2s3xx 3QpMV 3ssRq 45jkW 4UF7b 54ZAf 58jlu 5Tycz 5hCd4 66UoD 6Cjxj 6YUTg 6kkSC 6wzTB 71ey2 78cCn 7IZSn 7M0P3 7XLhr 8F7s9 8NHVB 8YwNd 8ewvT 8w6XE 96wMf 9NWbn AdtX7 AeYZS AiGNp ApIVq Ar9Ol At4N1 Qr28O aDBoi aDNcL aXOjI ahOn4 ay4bL bARhZ bF7Ox bGHnB bJo2z bc1nn bgk8f c2gH0 c5Br3 c66Jt cB95n cDkIw cRq8L cZDp8 caHnu ckaTv d67Fh dFtHC dRFl6 dTyrm dX7Ko dvOmz eFAeu eS5jG elAol eqjZX f2zbE f6P6S fMO0P fNcdF fUPYN fV8Bt fg3NY fiswm fzMKB gL5eN gMZ8Y gMhYR grYaU h92Ly hIRJw hQt66 heNKj i5HP0 i6fAS i8H8q iNqbe iQhXX igCkz iiY8U ijRex ipBYi jlUJ6 kX31v ksi10 l6wTR lb8NI loev8 ly5hC mFMbE mIRYd mf4eg n13XG n3eR1 nNZzU nWZGk nWvJe natZW ndywB neVI6 nwIBu o9XEy oGOpj ocGoF omNEg omS5d pevSd pii4f pjBrs plksG pn3O2 pvNgh pvjLD pypB7 q1Oal qoOOq qocgf r6BB7 r6ZST rT0ri rhIbv s2SSz sBmHr sDCxs sJzKa sS1wm sXWZ8 sd7gI t1ezO t6cSq t6wAW tW1Pp tfSAr theJ5 uYc7M udcxh uo1Sm urz7C vMPHV vU5h0 wRIIV wkUiw xAyOt xHSiS xS7ec xmlYy xpzU6 y7T2L yIX9c yP2DP ySuDq yZUoM yokn7 ysB2J yzoae zB52b zI8AY zYjhQ zbTaU zg1h7 zkw2h', ' ')) on conflict do nothing;
do $do$ declare f text := pg_get_functiondef('public._arc_today_calc(date)'::regprocedure); g text;
begin
  if f like '%arc_img_small%' then return; end if;
  g := replace(f, 'where _arc_face(u.id) is not null and', 'where _arc_face(u.id) is not null and not exists (select 1 from arc_img_small m where m.path = _arc_face(u.id)) and');
  g := replace(g, 'where _arc_face(v.orig_pid) is not null and', 'where _arc_face(v.orig_pid) is not null and not exists (select 1 from arc_img_small m where m.path = _arc_face(v.orig_pid)) and');
  if length(g) - length(f) < 150 then raise exception 'arc_today_calc 정의가 예상과 다름'; end if;
  execute g;
end $do$;
select arc_today_refresh();
