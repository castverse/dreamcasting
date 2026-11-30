-- 124 나 탭 두 정체성(플랫폼 설계 리뷰 2단계)
-- director(캐스팅 감독): 내 표의 배역 태그와 매체 분포(캐스팅 DNA), 주연과 조연, 원작 그대로, 시즌별 적중, 촉 안목
-- manager(매니지먼트 대표, 실제 소속사와 무관): 팔로우한 배우가 후보로 오른 열린 배역, 1위인 배역, 화력 순위
create or replace function public.me_identity() returns jsonb language sql stable security definer set search_path to 'public' as $$
with u as (select auth.uid() id),
myv as (select v.role_id, v.candidate_id from votes v where v.user_id = (select id from u)
        union all select a.role_id, a.candidate_id from votes_archive a where a.user_id = (select id from u)),
tg as (select d.id, d.grp, d.label, count(*) n from myv join role_tag rt on rt.role_id = myv.role_id and rt.status = 'live'
       join role_tag_def d on d.id = rt.tag_id group by 1, 2, 3),
cats as (select t.cat, count(*) n from myv join roles r on r.id = myv.role_id join topics t on t.id = r.topic_id group by 1),
slots as (select count(*) filter (where r.slot like '%lead') lead, count(*) filter (where r.slot like '%sub' or r.slot = 'support') sub
          from myv join roles r on r.id = myv.role_id),
seasons as (select sw.no from season_week sw where sw.no <= season_no(now()) order by sw.no desc limit 6),
fans as (select f.person_id pid, p.name from fan_follows f join people p on p.id = f.person_id where f.user_id = (select id from u)),
fr as (select person_id, rank, score from fire_daily where day = (select max(day) from fire_daily)),
races as (select c.person_id pid, r.id rid, t.id tid, t.title, r.ch,
            (select count(*) from votes v where v.candidate_id = c.id) vv,
            (select max(cnt) from (select count(*) cnt from votes v2 where v2.role_id = r.id group by v2.candidate_id) z) topv
          from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
          where c.in_set and c.person_id in (select pid from fans) and t.closed_at is null and t.opens_at <= now() and t.closes_at > now()
            and coalesce(t.auto->>'status', '') <> 'pending')
select case when (select id from u) is null then null else jsonb_build_object(
  'director', jsonb_build_object(
    'votes', (select count(*) from myv),
    'keeps', (select count(*) from role_keep k where k.user_id = (select id from u)),
    'lead', (select lead from slots), 'sub', (select sub from slots),
    'tags', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'g', grp, 'l', label, 'n', n) order by n desc) from (select * from tg order by n desc limit 9) x), '[]'),
    'cats', coalesce((select jsonb_agg(jsonb_build_object('cat', cat, 'n', n) order by n desc) from cats), '[]'),
    'seasons', coalesce((select jsonb_agg(jsonb_build_object('no', no) || season_me(no) order by no desc) from seasons), '[]'),
    'eye', eye_board(1)->'me'),
  'manager', jsonb_build_object(
    'actors', coalesce((select jsonb_agg(jsonb_build_object('pid', f.pid, 'name', f.name, 'rank', fr.rank, 'score', fr.score,
        'races', (select count(*) from races x where x.pid = f.pid),
        'leading', (select count(*) from races x where x.pid = f.pid and x.vv > 0 and x.vv >= x.topv),
        'best', (select jsonb_build_object('tid', x.tid, 'title', x.title, 'ch', x.ch, 'rid', x.rid, 'v', x.vv) from races x where x.pid = f.pid order by x.vv desc, x.rid limit 1))
      order by fr.rank nulls last, f.name) from fans f left join fr on fr.person_id = f.pid), '[]'))) end
$$;
grant execute on function public.me_identity() to authenticated;
