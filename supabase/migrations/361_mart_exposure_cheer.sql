-- 361 (12/18 David 승인): 데이터 상품 보강
-- mart.role_exposure: 화제 판에서 배역마다 보여 준 배우(hot_set shown)와 실제로 고른 배우(vote_done pick). "보고도 안 고른 배우" 신호
--   주 x 배역 x 배우, shown(보여 준 묶음 수), picked(고른 수), pick_rate, viewers(본 사람 수, k_col). QA 방문 번호와 테스트 계정 제외
-- mart.guest_cheer_daily: 날짜 x 배우, 로그인하지 않은 응원 수와 응원한 방문 번호 수(k_col). QA 제외
create or replace view mart.role_exposure as
with ev as (
  select e.created_at, e.sid, e.user_id, e.role_id, e.kind, e.meta
    from public.ux_events e left join public.profiles pr on pr.id = e.user_id
   where e.kind in ('hot_set', 'vote_done') and e.meta ? 'shown' and e.role_id is not null
     and coalesce(e.sid, '') not like 'qa\_%' and pr.test_tag is null),
sh as (
  select date_trunc('week', ev.created_at)::date week, ev.role_id, coalesce(ev.user_id::text, ev.sid) who, s.tok
    from ev, jsonb_array_elements_text(ev.meta->'shown') s(tok) where ev.kind = 'hot_set'),
pk as (
  select distinct ev.role_id, coalesce(ev.user_id::text, ev.sid) who, ev.meta->>'pick' tok
    from ev where ev.kind = 'vote_done' and ev.meta ? 'pick'),
res as (
  select sh.week, sh.role_id, sh.tok, sh.who, (pk.tok is not null) picked
    from sh left join pk on pk.role_id = sh.role_id and pk.who = sh.who and pk.tok = sh.tok),
pid as (
  select res.*, case when res.tok like 'c%' then (select c.person_id from public.candidates c where c.id = substr(res.tok, 2)::bigint)
                     when res.tok like 'p%' then substr(res.tok, 2)::bigint end person_id,
         res.tok like 'p%' from_pool
    from res where res.tok ~ '^[cp][0-9]+$')
select pid.week, pid.role_id, r.ch role_name, t.title, pid.person_id, p.name, bool_or(pid.from_pool) from_pool,
       count(*) shown, count(*) filter (where pid.picked) picked,
       round(count(*) filter (where pid.picked)::numeric / nullif(count(*), 0), 3) pick_rate,
       count(distinct pid.who) viewers
  from pid join public.roles r on r.id = pid.role_id join public.topics t on t.id = r.topic_id
  left join public.people p on p.id = pid.person_id
 where pid.person_id is not null
 group by 1, 2, 3, 4, 5, 6;

create or replace view mart.guest_cheer_daily as
select g.day, g.person_id, p.name, count(*) cheers, count(distinct g.sid) visitors
  from public.guest_cheer g left join public.people p on p.id = g.person_id
 where coalesce(g.sid, '') not like 'qa\_%'
 group by 1, 2, 3;

revoke all on mart.role_exposure, mart.guest_cheer_daily from public, anon, authenticated;

insert into mart.catalog(name, title, grain, measures, k_col, note) values
 ('role_exposure', '보고도 안 고른 배우', '주 x 배역 x 배우', 'shown, picked, pick_rate, viewers', 'viewers',
  '화제 판에서 배역마다 4명씩 보여 준 묶음(hot_set)과 실제 선택(vote_done pick). 후보 풀 배우(from_pool)는 판 후보가 아니어도 노출됨. 노출 대비 선택률로 배역 적합도의 음의 신호'),
 ('guest_cheer_daily', '게스트 응원', '날짜 x 배우', 'cheers, visitors', 'visitors',
  '로그인 없이 누른 오늘의 응원(356). 방문 번호 기준 배우당 하루 1번. 로그인 응원과 합친 지표는 _cheer_all')
on conflict (name) do update set title = excluded.title, grain = excluded.grain, measures = excluded.measures, k_col = excluded.k_col, note = excluded.note;
