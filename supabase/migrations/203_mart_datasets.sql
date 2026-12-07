-- 12/7 David: 판매용 데이터 세트 12개 추가(데이터 세트는 가장 중요한 수익원, 계속 고도화)
-- 모두 테스트 계정(is_test_user)과 비로그인 QA(sid qa_)를 뺌. 관리자 mart_export(ds, k)가 catalog의 k_col 기준으로 k명 미만 칸을 뺌

-- 1. IP 영상화 수요: 판(작품 x 권역판)별 수요
create or replace view mart.ip_demand as
with v as (select r.topic_id, v.user_id, v.created_at from votes v join roles r on r.id = v.role_id where not public.is_test_user(v.user_id)),
w as (select topic_id, user_id, created_at from topic_wants where not public.is_test_user(user_id)),
x as (select topic_id, coalesce(user_id::text, sid) who from vs_log where topic_id is not null and not bad and not public.is_test_user(user_id) and coalesce(sid,'') not like 'qa\_%')
select t.id topic_id, t.title, t.cat, t.work->>'tmdb_id' tmdb_id, t.work->>'kind' media, t.src_medium, t.dst_medium, t.opens_at::date opened,
  (select count(*) from w where w.topic_id = t.id) wants,
  (select count(*) from w where w.topic_id = t.id and w.created_at > now() - interval '30 days') wants_30d,
  (select count(distinct user_id) from v where v.topic_id = t.id) voters,
  (select count(*) from v where v.topic_id = t.id and v.created_at > now() - interval '7 days') votes_7d,
  (select count(*) from x where x.topic_id = t.id) vs_plays,
  (select count(distinct who) from (select user_id::text who from v where v.topic_id = t.id union select user_id::text from w where w.topic_id = t.id union select who from x where x.topic_id = t.id) u) users
from topics t where t.opens_at <= now();

-- 2. 대체 불가 지수: 리메이크 판에서 원작 배우와 새 얼굴 중 원작을 고른 비율(VS 원작 대결)
create or replace view mart.irreplaceable_index as
select l.role_id, t.title, t.cat, r.ch, coalesce(r.orig, l.meta->>'orig') orig_actor, r.orig_pid,
  count(*) filter (where l.meta->>'w' = 'orig') picks_orig, count(*) filter (where l.meta->>'w' = 'new') picks_new,
  round(count(*) filter (where l.meta->>'w' = 'orig')::numeric / nullif(count(*) filter (where l.meta->>'w' in ('orig','new')), 0) * 100, 1) orig_pct,
  count(distinct coalesce(l.user_id::text, l.sid)) users
from vs_log l join roles r on r.id = l.role_id join topics t on t.id = r.topic_id
where l.kind = 'orig' and not l.bad and l.meta->>'w' in ('orig','new') and not public.is_test_user(l.user_id) and coalesce(l.sid,'') not like 'qa\_%'
group by l.role_id, t.title, t.cat, r.ch, coalesce(r.orig, l.meta->>'orig'), r.orig_pid;

-- 3. 배우 x 배역 유형 적합도: 배역 태그(role_tag_def)와 연기 결 유형(roles.rtype)별로 어떤 배우가 표를 받는지
create or replace view mart.actor_archetype_fit as
with v as (select v.user_id, c.person_id, c.role_id from votes v join candidates c on c.id = v.candidate_id where c.person_id is not null and not public.is_test_user(v.user_id)),
d as (select 'tag' dim, rt.tag_id k, v.* from v join role_tag rt on rt.role_id = v.role_id and coalesce(rt.status,'') <> 'rejected' and (rt.main or coalesce(rt.conf,1) >= .5)
      union all select 'rtype', r.rtype, v.* from v join roles r on r.id = v.role_id where r.rtype is not null)
select d.dim, d.k archetype, coalesce(td.label, d.k) label, d.person_id, p.name, count(*) votes, count(distinct d.user_id) users,
  round(count(*)::numeric / nullif(sum(count(*)) over (partition by d.dim, d.k), 0) * 100, 1) share_in_archetype
from d join people p on p.id = d.person_id left join role_tag_def td on d.dim = 'tag' and td.id = d.k
group by d.dim, d.k, td.label, d.person_id, p.name;

-- 4. 커플 케미 지수: VS 커플 대결(두 배우 조합) 승률
create or replace view mart.couple_chemistry as
with l as (select meta->>'w' w, meta->>'l' lo, coalesce(user_id::text, sid) who, (meta->>'rm')::bigint rm, (meta->>'rf')::bigint rf from vs_log
           where kind = 'chem' and not bad and meta ? 'w' and not public.is_test_user(user_id) and coalesce(sid,'') not like 'qa\_%'),
s as (select w pair, rm, rf, 1 win, who from l union all select lo, rm, rf, 0, who from l)
select s.pair, r1.topic_id, t.title, r1.ch ch_1, r2.ch ch_2,
  c1.name actor_1, c2.name actor_2, c1.person_id person_1, c2.person_id person_2,
  sum(win) wins, count(*) plays, round(sum(win)::numeric / count(*) * 100, 1) win_pct,
  round((sum(win) + 2)::numeric / (count(*) + 4) * 100, 1) win_pct_adj, count(distinct who) users
from s join candidates c1 on c1.id = split_part(s.pair, '-', 1)::bigint join candidates c2 on c2.id = split_part(s.pair, '-', 2)::bigint
left join roles r1 on r1.id = c1.role_id left join roles r2 on r2.id = c2.role_id left join topics t on t.id = r1.topic_id
where s.pair ~ '^[0-9]+-[0-9]+$'
group by s.pair, r1.topic_id, t.title, r1.ch, r2.ch, c1.name, c2.name, c1.person_id, c2.person_id;

-- 5. 권역 넘는 캐스팅 수요: 권역판(한국판, 미국판, 중국판, 일본판, 리메이크 2.0)별로 어느 권역 배우가 표를 받는지
create or replace view mart.cross_region_demand as
select t.cat version, coalesce(t.work->>'region', '?') work_region, coalesce(p.region, '?') actor_region, c.person_id, p.name,
  count(*) votes, count(distinct v.user_id) users
from votes v join candidates c on c.id = v.candidate_id join roles r on r.id = c.role_id join topics t on t.id = r.topic_id left join people p on p.id = c.person_id
where not public.is_test_user(v.user_id) and t.cat in ('us2k','k2us','k2cn','k2jp','k2','jp2k')
group by t.cat, t.work->>'region', p.region, c.person_id, p.name;

-- 6. 캐스팅 확률 추이: 촉(배역 대결 예측)의 걸린 포인트와 결과
create or replace view mart.casting_forecast as
with b as (select market_id, side, sum(stake) stake, count(*) n, count(distinct user_id) u from pm_bet where not public.is_test_user(user_id) group by 1, 2)
select m.id market_id, m.kind, m.topic_id, t.title, r.ch, m.la label_a, m.lb label_b, ca.name actor_a, cb.name actor_b, m.created_at, coalesce(m.resolve_at, m.closes_at) resolve_at, m.status, m.win,
  m.va result_a, m.vb result_b,
  coalesce((select stake from b where b.market_id = m.id and side = 'a'), 0) stake_a, coalesce((select stake from b where b.market_id = m.id and side = 'b'), 0) stake_b,
  round(coalesce((select stake from b where b.market_id = m.id and side = 'a'), 0)::numeric / nullif(coalesce((select sum(stake) from b where b.market_id = m.id), 0), 0) * 100, 1) implied_a_pct,
  coalesce((select sum(u) from b where b.market_id = m.id), 0) users
from pm_market m left join topics t on t.id = m.topic_id left join roles r on r.id = m.role_id left join candidates ca on ca.id = m.a and m.kind in ('role','vs') left join candidates cb on cb.id = m.b and m.kind in ('role','vs');

-- 6-2. 팬 1위와 실제 캐스팅 일치
create or replace view mart.fan_alignment as
with tot as (select c.role_id, c.name, c.person_id, count(*) votes from votes v join candidates c on c.id = v.candidate_id where not public.is_test_user(v.user_id) group by 1, 2, 3),
rk as (select *, rank() over (partition by role_id order by votes desc) rk, sum(votes) over (partition by role_id) total from tot)
select r.id role_id, t.title, t.cat, r.ch, r.stage, r.actor actual_actor, f.name fan_top, f.votes fan_top_votes, f.total voters,
  (select rk from rk where rk.role_id = r.id and rk.name = r.actor limit 1) actual_rank_in_fans,
  coalesce(f.name = r.actor, false) matched
from roles r join topics t on t.id = r.topic_id left join rk f on f.role_id = r.id and f.rk = 1
where r.actor is not null and r.stage in ('cast','airing');

-- 7. 화제성과 팬심 선후 관계: 배우 x 날짜 패널(화제성 지수, 표, 새 팬, 뉴스 수)
create or replace view mart.hype_fan_panel as
with hx as (select day, ref::bigint person_id, idx from hype_day where kind = 'p' and ref ~ '^[0-9]+$')
select hx.day, hx.person_id, p.name, hx.idx hype_idx,
  (select count(*) from votes v join candidates c on c.id = v.candidate_id where c.person_id = hx.person_id and v.created_at::date = hx.day and not public.is_test_user(v.user_id)) votes,
  (select count(*) from fan_follows f where f.person_id = hx.person_id and f.created_at::date = hx.day and not public.is_test_user(f.user_id)) new_fans,
  (select count(*) from news_item n where p.name = any(n.names) and n.pub::date = hx.day and not n.hidden) news
from hx join people p on p.id = hx.person_id;
-- 7-2. 화제성이 며칠 뒤 표와 팬으로 이어지는지(지연 일수별 상관)
create or replace view mart.hype_lag_corr as
select g.lag_days, round(corr(a.hype_idx, b.votes + b.new_fans)::numeric, 3) corr_votes_fans, count(*) pairs, count(distinct a.person_id) users
from (values (0), (1), (3), (7)) g(lag_days)
join mart.hype_fan_panel a on true join mart.hype_fan_panel b on b.person_id = a.person_id and b.day = a.day + g.lag_days
group by g.lag_days;

-- 8. 시청 의향: 작품 x 주 x 이동 대상(OTT 등) 바깥 링크 클릭
create or replace view mart.watch_intent as
select date_trunc('week', o.created_at)::date week, o.topic_id, t.title, t.work->>'tmdb_id' tmdb_id, o.kind, coalesce(o.partner_id, '?') partner, o.page,
  count(*) clicks, count(distinct o.sid) sessions
from out_clicks o left join topics t on t.id = o.topic_id
where o.kind in ('watch','stream','official','work_tmdb','youtube') and coalesce(o.sid,'') not like 'qa\_%'
group by 1, o.topic_id, t.title, t.work->>'tmdb_id', o.kind, o.partner_id, o.page;

-- 9. 팬덤 겹침: 두 배우를 함께 팬으로 둔 사람 수
create or replace view mart.fandom_overlap as
with f as (select user_id, person_id from fan_follows where not public.is_test_user(user_id)),
n as (select person_id, count(*) fans from f group by 1)
select a.person_id person_a, pa.name name_a, b.person_id person_b, pb.name name_b, count(*) overlap, na.fans fans_a, nb.fans fans_b,
  round(count(*)::numeric / nullif(na.fans + nb.fans - count(*), 0), 3) jaccard
from f a join f b on a.user_id = b.user_id and a.person_id < b.person_id
join people pa on pa.id = a.person_id join people pb on pb.id = b.person_id join n na on na.person_id = a.person_id join n nb on nb.person_id = b.person_id
group by a.person_id, pa.name, b.person_id, pb.name, na.fans, nb.fans;

-- 10. 판타지 리그 시세: 라운드 x 배우 영입, 방출, 비용
create or replace view mart.league_market as
select f.round, f.person_id, p.name, count(*) adds, count(*) filter (where f.dropped_at is not null) drops, count(*) filter (where f.dropped_at is null) holding,
  round(avg(f.cost), 1) avg_cost, count(distinct f.user_id) managers
from fl_pick f join people p on p.id = f.person_id where not public.is_test_user(f.user_id)
group by f.round, f.person_id, p.name;

-- 11. 상상 CF 팬 카피: 배우와 제품에 팬이 쓴 광고 문구와 공감 수(숨김, 신고 제외)
create or replace view mart.fan_copy as
select c.id, c.tg, case when c.tg ~ '^p:[0-9]+$' then (select name from people where id = substr(c.tg, 3)::bigint) end actor, c.cat_id product, c.product product_name, c.txt, c.up likes, c.created_at::date written
from cf_copy c where not c.hidden and coalesce(c.reports, 0) < 3 and not public.is_test_user(c.user_id);

-- 12. 캐스팅 성향별 선호: 광장 1위와 얼마나 자주 같은지로 나눈 성향(대세형, 균형형, 개성형) x 후보
create or replace view mart.taste_segment_pref as
with v as (select v.user_id, v.role_id, v.candidate_id from votes v where not public.is_test_user(v.user_id)),
top as (select distinct on (role_id) role_id, candidate_id from (select role_id, candidate_id, count(*) n from v group by 1, 2) x order by role_id, n desc),
u as (select v.user_id, count(*) n, avg((v.candidate_id = top.candidate_id)::int) main_rate from v join top on top.role_id = v.role_id group by v.user_id having count(*) >= 5),
seg as (select user_id, case when main_rate >= .6 then '대세형' when main_rate >= .3 then '균형형' else '개성형' end segment from u)
select s.segment, r.id role_id, t.title, r.ch, c.id candidate_id, c.name actor, count(*) votes, count(distinct v.user_id) users
from v join seg s on s.user_id = v.user_id join candidates c on c.id = v.candidate_id join roles r on r.id = v.role_id join topics t on t.id = r.topic_id
group by s.segment, r.id, t.title, r.ch, c.id, c.name;

insert into mart.catalog values
 ('ip_demand', 'IP 영상화 수요', '판(작품 x 권역판)', '보고 싶어요, 30일 보고 싶어요, 투표자, 7일 표, VS 횟수, 참여 인원', 'users', '제작사, OTT 기획용. 작품은 TMDB id로 연결'),
 ('irreplaceable_index', '대체 불가 지수', '배역(원작 배우)', '원작 선택, 새 얼굴 선택, 원작 비율, 참여 인원', 'users', 'VS 원작 대결 기준'),
 ('actor_archetype_fit', '배우 x 배역 유형 적합도', '유형(배역 태그 36종, 연기 결 유형) x 배우', '표, 참여 인원, 유형 안 점유율', 'users', '캐스팅 디렉터, 소속사용'),
 ('couple_chemistry', '커플 케미 지수', '두 배우 조합', '승, 대결 수, 승률, 보정 승률(+2/+4), 참여 인원', 'users', 'VS 커플 대결 기준'),
 ('cross_region_demand', '권역 넘는 캐스팅 수요', '권역판 x 작품 권역 x 배우 권역 x 배우', '표, 참여 인원', 'users', '한국 배우의 미국판, 중국판, 일본판 수요 등'),
 ('casting_forecast', '캐스팅 확률(촉)', '촉 마켓', '양쪽 걸린 포인트, 내재 확률, 결과', 'users', '포인트 시장의 예측 확률과 실제 결과'),
 ('fan_alignment', '팬 1위와 실제 캐스팅 일치', '실제 캐스팅이 정해진 배역', '팬 1위, 실제 배우, 팬 순위 안 실제 배우 순위, 일치 여부', 'voters', ''),
 ('hype_fan_panel', '화제성과 팬심 패널', '날짜 x 배우', '화제성 지수, 표, 새 팬, 뉴스 수', null, '분석가용 원자료. k 기준 대신 지수가 있는 행 전체(k=1로 받기)'),
 ('hype_lag_corr', '화제성이 표와 팬으로 이어지는 시차', '지연 일수(0, 1, 3, 7)', '상관 계수, 쌍 수', 'users', ''),
 ('watch_intent', '시청 의향', '주 x 작품 x 이동 종류 x 대상', '클릭, 세션', 'sessions', 'OTT, 광고용'),
 ('fandom_overlap', '팬덤 겹침 지도', '두 배우', '함께 팬인 사람 수, 각 팬 수, 자카드 지수', 'overlap', '개인 성향 추론에 가까워 k를 더 엄격히(100 이상 권장)'),
 ('league_market', '판타지 리그 시세', '라운드 x 배우', '영입, 방출, 보유, 평균 비용, 매니저 수', 'managers', ''),
 ('fan_copy', '상상 CF 팬 카피', '카피 한 줄', '문구, 공감 수', 'likes', '유저 글이라 외부 판매 전 약관의 이용 허락 범위 확인'),
 ('taste_segment_pref', '캐스팅 성향별 선호', '성향(대세형, 균형형, 개성형) x 배역 x 후보', '표, 참여 인원', 'users', '성향은 5표 이상 유저의 광장 1위 일치율로 나눔')
on conflict (name) do update set title = excluded.title, grain = excluded.grain, measures = excluded.measures, k_col = excluded.k_col, note = excluded.note;

-- k 기준 열이 없는 데이터 세트(원자료 패널)는 거르지 않고 내려받음
create or replace function public.mart_export(ds text, k int default 50, lim int default 5000)
returns jsonb language plpgsql security definer set search_path to 'public', 'mart' as $$
declare kc text; q text; out jsonb;
begin
  perform admin_check();
  if not exists (select 1 from mart.catalog where name = ds) then raise exception '없는 데이터 세트예요'; end if;
  select k_col into kc from mart.catalog where name = ds;
  q := format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from (select * from mart.%I %s limit %s) x', ds,
              case when kc is null then '' else format('where %I >= %s', kc, greatest(k, 1)) end, least(greatest(lim, 1), 50000));
  execute q into out;
  return jsonb_build_object('ds', ds, 'k', k, 'rows', out, 'catalog', (select to_jsonb(c) from mart.catalog c where c.name = ds));
end $$;
