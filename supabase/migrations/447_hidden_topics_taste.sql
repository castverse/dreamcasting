-- 12/23 가상 유저 체험에서 나온 문제
-- 1) 숨겨 둔 판(opens_at 2099)이 배우 페이지, 나 탭, 소식에서 열린 판으로 나와 "마감 D-26111"이 보였음: opens_at 조건
-- 2) 내 캐스팅 성향(my_taste)이 지난 회차 표(votes_archive)를 빼고 세어 "던진 표 169"와 "표 29개"가 어긋났음. 전체 1위와 일치는 그 회차의 1위와 비교
-- 3) "정색할 때"가 "정●●"로 가려지던 것: 허용 낱말
do $mig$
declare d text;
begin
  d := pg_get_functiondef('public.person_page(bigint)'::regprocedure);
  if position($a$(t.closed_at is null and t.closes_at > now() and r.stage$a$ in d) = 0 then raise exception 'person_page(bigint): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$(t.closed_at is null and t.closes_at > now() and r.stage$a$, $b$(t.closed_at is null and t.opens_at <= now() and t.closes_at > now() and r.stage$b$);
  execute d;
  d := pg_get_functiondef('public.user_page(text)'::regprocedure);
  if position($a$where pp.id = u and t.closed_at is null and t.closes_at > now()$a$ in d) = 0 then raise exception 'user_page(text): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$where pp.id = u and t.closed_at is null and t.closes_at > now()$a$, $b$where pp.id = u and t.closed_at is null and t.opens_at <= now() and t.closes_at > now()$b$);
  execute d;
  d := pg_get_functiondef('public.my_insights()'::regprocedure);
  if position($a$where c.in_set and t.closed_at is null and t.closes_at>now()$a$ in d) = 0 then raise exception 'my_insights(): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$where c.in_set and t.closed_at is null and t.closes_at>now()$a$, $b$where c.in_set and t.closed_at is null and t.opens_at<=now() and t.closes_at>now()$b$);
  execute d;
  d := pg_get_functiondef('public.news_feed(integer,text,text[])'::regprocedure);
  if position($a$from topics t where t.closed_at is null and (t.closes_at is null$a$ in d) = 0 then raise exception 'news_feed(integer,text,text[]): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$from topics t where t.closed_at is null and (t.closes_at is null$a$, $b$from topics t where t.closed_at is null and t.opens_at <= now() and (t.closes_at is null$b$);
  if position($a$'open', t.closed_at is null and (t.closes_at$a$ in d) = 0 then raise exception 'news_feed(integer,text,text[]): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$'open', t.closed_at is null and (t.closes_at$a$, $b$'open', t.closed_at is null and t.opens_at <= now() and (t.closes_at$b$);
  execute d;
  d := pg_get_functiondef('public.person_news_facts(text)'::regprocedure);
  if position($a$'open', t.closed_at is null and (t.closes_at$a$ in d) = 0 then raise exception 'person_news_facts(text): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$'open', t.closed_at is null and (t.closes_at$a$, $b$'open', t.closed_at is null and t.opens_at <= now() and (t.closes_at$b$);
  execute d;
  d := pg_get_functiondef('public.my_taste(integer)'::regprocedure);
  if position($a$  mv as (
    select v.role_id, c.name pick, r.slot, r.orig, r.ch, t.id tid, t.title, t.cat, coalesce(t.work->'genres','[]'::jsonb) g
    from votes v join me on v.user_id = me.u join$a$ in d) = 0 then raise exception 'my_taste(integer): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$  mv as (
    select v.role_id, c.name pick, r.slot, r.orig, r.ch, t.id tid, t.title, t.cat, coalesce(t.work->'genres','[]'::jsonb) g
    from votes v join me on v.user_id = me.u join$a$, $b$  allv as (
    select v.role_id, v.candidate_id, 0 season from votes v join me on v.user_id = me.u
    union all select a.role_id, a.candidate_id, a.season from votes_archive a join me on a.user_id = me.u
  ),
  mv as (
    select v.role_id, v.season, c.name pick, r.slot, r.orig, r.ch, t.id tid, t.title, t.cat, coalesce(t.work->'genres','[]'::jsonb) g
    from allv v join$b$);
  if position($a$  top1 as (
    select mv.role_id, (select c2.name from candidates c2 left join votes v2 on v2.candidate_id = c2.id where c2.role_id = mv.role_id group by c2.id, c2.name order by count(v2.*) desc, c2.id limit 1) = mv.pick hit
    from mv
  ),
  done as (select distinct tid from mv),$a$ in d) = 0 then raise exception 'my_taste(integer): 고칠 자리를 찾지 못함'; end if;
  d := replace(d, $a$  top1 as (
    select mv.role_id, (select c2.name from candidates c2 left join votes v2 on v2.candidate_id = c2.id where c2.role_id = mv.role_id group by c2.id, c2.name order by count(v2.*) desc, c2.id limit 1) = mv.pick hit
    from mv
  ),
  done as (select distinct tid from mv),$a$, $b$  tally as (
    select v2.role_id, 0 season, v2.candidate_id, count(*) n from votes v2 where v2.role_id in (select role_id from allv where season = 0) group by 1, 3
    union all select a.role_id, a.season, a.candidate_id, count(*) from votes_archive a where (a.role_id, a.season) in (select role_id, season from allv where season <> 0) group by 1, 2, 3
  ),
  lead1 as (select distinct on (y.role_id, y.season) y.role_id, y.season, c2.name from tally y join candidates c2 on c2.id = y.candidate_id order by y.role_id, y.season, y.n desc, c2.id),
  top1 as (select mv.role_id, l.name = mv.pick hit from mv join lead1 l on l.role_id = mv.role_id and l.season = mv.season),
  done as (select distinct tid from mv where season = 0),$b$);
  execute d;
end $mig$;
insert into bad_word_allow(w) select x.w from (values ('정색'),('염색'),('채색'),('각색'),('탈색'),('검색'),('변색'),('본색'),('인색'),('무색'),('특색'),('사색'),('퇴색'),('생색'),('난색')) x(w) where not exists (select 1 from bad_word_allow b where b.w = x.w);
