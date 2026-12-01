-- 150 연말 결산(#recap/연도). 12/1 David 승인 디자인: 표지, 광장의 1년, 올해의 배우, 나의 안목, 공유 카드
-- 표는 votes와 votes_archive를 합쳐 연도(한국 시간) 안의 것만. 배역 1위는 지금까지 모인 모든 표 기준
create or replace function year_recap(y int default null) returns jsonb language sql stable security definer set search_path = public as $$
with prm as (select coalesce(y, extract(year from now() at time zone 'Asia/Seoul')::int) yy, auth.uid() u),
rng as (select yy, u, make_timestamptz(yy, 1, 1, 0, 0, 0, 'Asia/Seoul') t0, make_timestamptz(yy + 1, 1, 1, 0, 0, 0, 'Asia/Seoul') t1 from prm),
rv as materialized (select user_id, role_id, candidate_id, weight, created_at from votes
  union all select user_id, role_id, candidate_id, weight, created_at from votes_archive),
win as materialized (select distinct on (role_id) role_id, candidate_id, w, sum(w) over (partition by role_id) tot
  from (select role_id, candidate_id, sum(weight) w from rv group by 1, 2) q order by role_id, w desc, candidate_id),
yv as materialized (select rv.* from rv, rng where created_at >= rng.t0 and created_at < rng.t1),
tally as (select role_id, candidate_id, sum(weight) w from yv group by 1, 2),
rt as (select role_id, sum(w) tot from tally group by 1),
rk as (select t.*, rt.tot, row_number() over (partition by t.role_id order by t.w desc, t.candidate_id) rn from tally t join rt using (role_id)),
close_ as (select a.role_id, a.candidate_id c1, a.w w1, b.candidate_id c2, b.w w2, a.tot from rk a join rk b on b.role_id = a.role_id and b.rn = 2 where a.rn = 1 and a.tot >= 5
           order by (a.w - b.w)::numeric / a.tot, a.tot desc limit 1),
pw as (select c.person_id pid, sum(v.weight) w from yv v join candidates c on c.id = v.candidate_id where c.person_id is not null group by 1),
top5 as (select pw.*, p.name, row_number() over (order by pw.w desc, p.name) rn from pw join people p on p.id = pw.pid and not coalesce(p.blocked, false) order by pw.w desc limit 5),
my as (select m.*, c.person_id, c.name, ro.topic_id, ro.ch, t.title, coalesce(wn.candidate_id = m.candidate_id and wn.tot >= 3, false) hit
       from yv m join rng on m.user_id = rng.u join candidates c on c.id = m.candidate_id join roles ro on ro.id = m.role_id join topics t on t.id = ro.topic_id
       left join win wn on wn.role_id = m.role_id),
pre as (select my.*, 1 + (select count(*) from (select r2.candidate_id, sum(r2.weight) w from rv r2 where r2.role_id = my.role_id and r2.created_at < my.created_at group by 1) q
          where q.w > coalesce((select sum(r3.weight) from rv r3 where r3.role_id = my.role_id and r3.candidate_id = my.candidate_id and r3.created_at < my.created_at), 0)) prank
        from my where hit),
ub as (select user_id, count(*) n, count(*) filter (where wn.candidate_id = v.candidate_id and wn.tot >= 3) h from yv v left join win wn on wn.role_id = v.role_id
       group by 1 having count(*) >= 3),
urk as (select user_id, row_number() over (order by h::numeric / n desc, n desc) r, count(*) over () cnt from ub),
pmain as (select person_id, array(select grp from (select genre_grp(g) grp, count(*) n from credit c join work w on w.id = c.work_id, unnest(w.genres) g
           where c.person_id = x.person_id group by 1 having genre_grp(g) is not null order by 2 desc limit 2) z) main,
           (select count(*) from credit c where c.person_id = x.person_id) works
          from (select distinct person_id from my where person_id is not null) x),
tend as (select my.person_id,
           (cardinality(pm.main) > 0 and exists (select 1 from jsonb_array_elements_text(coalesce((select work->'genres' from topics where id = my.topic_id), '[]'::jsonb)) g where genre_grp(g) is not null)
              and not exists (select 1 from jsonb_array_elements_text(coalesce((select work->'genres' from topics where id = my.topic_id), '[]'::jsonb)) g where genre_grp(g) = any(pm.main))) tf,
           pm.works < 10 fresh, coalesce(p.region, 'kr') <> 'kr' intl
         from my join pmain pm on pm.person_id = my.person_id join people p on p.id = my.person_id)
select jsonb_build_object('year', (select yy from rng),
  'plaza', jsonb_build_object(
    'votes', (select count(*) from yv), 'voters', (select count(distinct user_id) from yv),
    'duels', (select count(*) from vs_log, rng where at >= rng.t0 and at < rng.t1 and not coalesce(bad, false)),
    'topics', (select count(*) from topics, rng where opens_at >= rng.t0 and opens_at < rng.t1 and opens_at <= now()),
    'posters', (select count(*) from fan_art, rng where status = 'live' and created_at >= rng.t0 and created_at < rng.t1),
    'hot', (select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'title', title, 'n', n) order by n desc), '[]'::jsonb) from (
             select ro.topic_id tid, t.title, count(*) n from yv join roles ro on ro.id = yv.role_id join topics t on t.id = ro.topic_id group by 1, 2 order by 3 desc limit 3) h),
    'close', (select jsonb_build_object('tid', ro.topic_id, 'title', t.title, 'ch', ro.ch, 'a', c1.name, 'b', c2.name,
               'sa', round(100.0 * x.w1 / (x.w1 + x.w2), 1), 'sb', round(100.0 * x.w2 / (x.w1 + x.w2), 1), 'gap', x.w1 - x.w2, 'tot', x.tot)
              from close_ x join roles ro on ro.id = x.role_id join topics t on t.id = ro.topic_id join candidates c1 on c1.id = x.c1 join candidates c2 on c2.id = x.c2),
    'actors', (select coalesce(jsonb_agg(jsonb_build_object('pid', a.pid, 'name', a.name, 'w', a.w,
               'won', (select count(*) from win wn join candidates c on c.id = wn.candidate_id where c.person_id = a.pid and wn.tot >= 3),
               'lead', (select jsonb_build_object('tid', ro.topic_id, 'title', t.title, 'ch', ro.ch) from win wn join candidates c on c.id = wn.candidate_id
                        join roles ro on ro.id = wn.role_id join topics t on t.id = ro.topic_id where c.person_id = a.pid order by wn.tot desc limit 1),
               'fans', (select count(*) from fan_follows f, rng where f.person_id = a.pid and f.created_at >= rng.t0 and f.created_at < rng.t1),
               'tf', case when a.rn = 1 then actor_transform(a.pid)->'index' end) order by a.rn), '[]'::jsonb) from top5 a)),
  'me', case when (select u from rng) is null then null else jsonb_build_object(
      'nick', (select nickname from profiles, rng where id = rng.u),
      'picks', (select count(*) from my), 'hits', (select count(*) from my where hit),
      'rate', (select round(100.0 * count(*) filter (where hit) / nullif(count(*), 0)) from my),
      'pct', (select ceil(100.0 * r / cnt) from urk, rng where user_id = rng.u),
      'early', (select count(*) from pre where prank >= 3),
      'fast', (select jsonb_build_object('tid', topic_id, 'title', title, 'ch', ch, 'name', name, 'prank', prank, 'at', created_at) from pre where prank >= 2 order by prank desc, created_at limit 1),
      'fav', (select jsonb_build_object('pid', person_id, 'name', max(name), 'n', count(*)) from my where person_id is not null group by person_id order by count(*) desc, max(created_at) desc limit 1),
      'tf', (select round(100.0 * count(*) filter (where tf) / nullif(count(*), 0)) from tend),
      'fresh', (select round(100.0 * count(*) filter (where fresh) / nullif(count(*), 0)) from tend),
      'intl', (select round(100.0 * count(*) filter (where intl) / nullif(count(*), 0)) from tend)) end)
$$;
grant execute on function year_recap(int) to anon, authenticated;
