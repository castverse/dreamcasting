-- 오늘의 도감 A안(12/22 David: 사진 크기를 최대한 유지, 작품 이름은 두 번 쓰지 않음)
-- 1) 큰 PC 화면에서도 덜 흐리게 원본 폭 780px 미만인 배우, 배역 사진과 포스터를 뺌(411은 500px 미만)
-- 2) 포스터에 한국어 제목이 적혀 있는지 눈으로 확인한 표 arc_poster_ko. 적혀 있으면 화면에서 이름을 다시 쓰지 않음. 표에 없는 새 포스터는 이름을 씀
insert into arc_img_small(path) select distinct c.profile from _arc_today_works t join ip_cast c on c.key = t.key and c.ord <= 3
 where substr(c.profile, 2, 5) = any(string_to_array('14gxq 16E3V 1Alwv 1MYnP 1flmg 242dN 25nBt 26YGO 2MQkX 2PqeV 2zuxo 33Auo 375rx 3Fj9b 3HAYJ 3N97W 3OuZ6 3n3Q0 4Akev 4OSOu 4U0cN 4UbSS 4W8lC 4slyX 55TYo 58DGE 5H0Zk 5MgWM 5Op0G 5gdTh 5hUIu 69gby 6RBiK 7EhOO 7F8pX 7ZMUH 7bEs0 7m4Hr 7ruHM 83fLA 8hBRS 8ltdB 9Bkaz 9Cns3 9ptrn A4fj2 Akpzr IsOgM JQFzh a1OhZ aFwCp aKiKj aMenm aqxYI ayLdt bDdGh bJLka bZy15 cS9o9 cWCNU cj7d9 cjX32 d3NZR d3ThG dE665 dQpKi dWJhr daP8g dqTRc dt5bm eubPs ev2tT eyeBQ fXtGY fjxmH gFofV gLKek gN7x1 gruS0 hGIvc hKF1u hd72o hqR7w i0R2y i7HVX iDATQ iKQfz iMzzz irNR4 j65kO jCF77 jFz4s jgydG jihbL k1ALg kScVb kZUO2 ke9xv kgJP1 kgjb5 l1SK4 l1q77 l28ux l35QN l5GdF lAPYK lCL08 lU0yM liWpw lwpxo m2FWd m6k3S mH5JO mmGpW moZiU n8VeH nGM2A nJRkg nfHLo nnAH2 oIqRA oJ8Zw olgVi p0LjC pPtfI pV0Bv pZoqH pdM4u pkPjU pmdFP qejOQ qnGL0 r3o7e r679k rVJRX rXBiA rq5pQ s5Kgi s6qcQ ssfCP t94qZ tHPJU tcG6I tlAX3 toFCy tuZUc u0hl8 uDIPy uHVJP ulInu uu2PT vFZZ2 vX5te vj3Dy vtv57 w3ITl w4Noj wENUu wHKNh wLN0v wLuVc wOGbz wbuNQ wdytv wnQhT x4zo2 xGPT8 xMUCu xhItk xqnAR xzS16 y7ju1 yZu1u yayAw ygeyM ynu1x ynyE7 ysPp0 zIDcv zT9SI zV7Fl zXVHk zhR1U znYZO zqUpm zuFVY zxjXi', ' ')) on conflict do nothing;
insert into arc_img_small(path) select distinct t.poster from _arc_today_works t
 where substr(t.poster, 2, 5) = any(string_to_array('2uljx 3HX6b 3eUCQ 4D3Tm 65Mbb 6m8M5 9IIDb 9QysO ApL3W aLb0a b7wLX bJtKB bZq67 c9704 cnwNy dUqlD dYPBE e9vZx eICqC eK7FR elXJz fdgaa gbgYb jl4Gr jtBo4 k7WJy kJEcS kzsxL lcB43 nYhZn oC9ou oP0EH ooouI pY0Iu q8eVm qkyD0 qqB4f qw46Q ry9zM uNwgS uYjMw uiJfJ v7KZl vB17p vF1zd wTiBK xQw7V zgS98 zlFp1 zls29', ' ')) on conflict do nothing;
create table if not exists public.arc_poster_ko(path text primary key);
alter table public.arc_poster_ko enable row level security;
revoke all on public.arc_poster_ko from anon, authenticated;
insert into arc_poster_ko(path) select distinct t.poster from _arc_today_works t
 where not exists (select 1 from arc_img_small m where m.path = t.poster)
   and not substr(t.poster, 2, 5) = any(string_to_array('hzBky kHiBk 7Pn9I x23Fq 2qpBf vTbwq yZwbp 2y9dH 7yUY1 vlIyt 8qYlN fsaSX aSLgx zdYmI w2Rhj o5hxz 3nPXY 72Su8 cH9PM lVyaO 128FR qKir5 pjdPG 1HbFV qSaBh r5gJf p7ljj aPjpO sTNXM fshOP 8lj40 fXXq3 zVlPI qg7q0 hq55e', ' ')) on conflict do nothing;
do $do$ declare f text := pg_get_functiondef('public._arc_today_calc(date)'::regprocedure); g text;
begin
  if f like '%arc_poster_ko%' then return; end if;
  g := replace(f, 'over () c from _arc_today_works)', 'over () c from _arc_today_works w0 where not exists (select 1 from arc_img_small m where m.path = w0.poster))');
  g := replace(g, '''p'',p.poster,', '''p'',p.poster,''ko'',exists(select 1 from arc_poster_ko z where z.path = p.poster),');
  if length(g) - length(f) < 140 then raise exception 'arc_today_calc 정의가 예상과 다름'; end if;
  execute g;
end $do$;
select arc_today_refresh();
