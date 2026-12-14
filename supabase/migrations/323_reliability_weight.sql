-- 323: 같은 질문 다시 묻기에서 답이 자주 바뀌는 사람(mart.user_reliability reliable=false)의 표는
-- 데이터 상품에서 빼지 않고 가중치만 낮춤(12/14 David). 가중치는 app_config rel_low_w(기본 0.5).
-- 원래 숫자 칸(votes 등)은 그대로 두고, 가중 숫자를 *_w 칸으로 뒤에 더함.

insert into app_config(k,v) values('rel_low_w','{"w":0.5}') on conflict (k) do nothing;

create or replace function mart.rel_w(uid uuid) returns numeric language sql stable as $$
  select case when exists(select 1 from mart.user_reliability u where u.user_id=uid and u.reliable is false)
    then coalesce((select (v->>'w')::numeric from app_config where k='rel_low_w'),0.5) else 1 end
$$;

create or replace view mart.votes_human as
 SELECT user_id, role_id, candidate_id, weight, created_at, mart.rel_w(user_id) AS rel_w
   FROM votes v
  WHERE ((NOT is_assisted_vote(user_id, role_id, created_at)) AND (NOT is_agent_member(user_id)));

create or replace view mart.role_pref_daily as
 WITH v AS (
         SELECT v_1.user_id, v_1.role_id, v_1.candidate_id, v_1.weight, v_1.created_at, v_1.rel_w
           FROM mart.votes_human v_1
          WHERE (NOT is_test_user(v_1.user_id))
        )
 SELECT d.day, t.id AS topic_id, t.title, t.cat, r.id AS role_id, r.ch, c.id AS candidate_id, c.person_id, c.name AS actor,
    count(*) FILTER (WHERE ((v.created_at)::date = d.day)) AS votes_new,
    count(*) AS votes_cum,
    ( SELECT count(*) FROM v v2 WHERE ((v2.role_id = r.id) AND ((v2.created_at)::date <= d.day))) AS voters_role,
    coalesce(sum(v.rel_w) FILTER (WHERE ((v.created_at)::date = d.day)),0) AS votes_new_w,
    sum(v.rel_w) AS votes_cum_w
   FROM ((((( SELECT DISTINCT (v_1.created_at)::date AS day FROM v v_1) d
     JOIN v ON (((v.created_at)::date <= d.day)))
     JOIN candidates c ON ((c.id = v.candidate_id)))
     JOIN roles r ON ((r.id = c.role_id)))
     JOIN topics t ON ((t.id = r.topic_id)))
  GROUP BY d.day, t.id, t.title, t.cat, r.id, r.ch, c.id, c.person_id, c.name;

create or replace view mart.actor_archetype_fit as
 WITH v AS (
         SELECT v.user_id, c.person_id, c.role_id, v.rel_w
           FROM (mart.votes_human v JOIN candidates c ON ((c.id = v.candidate_id)))
          WHERE ((c.person_id IS NOT NULL) AND (NOT is_test_user(v.user_id)))
        ), d AS (
         SELECT 'tag'::text AS dim, rt.tag_id AS k, v.user_id, v.person_id, v.role_id, v.rel_w
           FROM (v JOIN role_tag rt ON (((rt.role_id = v.role_id) AND (COALESCE(rt.status, ''::text) <> 'rejected'::text) AND (rt.main OR (COALESCE(rt.conf, (1)::real) >= (0.5)::double precision)))))
        UNION ALL
         SELECT 'rtype'::text AS text, r.rtype, v.user_id, v.person_id, v.role_id, v.rel_w
           FROM (v JOIN roles r ON ((r.id = v.role_id)))
          WHERE (r.rtype IS NOT NULL)
        )
 SELECT d.dim, d.k AS archetype, COALESCE(td.label, d.k) AS label, d.person_id, p.name,
    count(*) AS votes,
    count(DISTINCT d.user_id) AS users,
    round((((count(*))::numeric / NULLIF(sum(count(*)) OVER (PARTITION BY d.dim, d.k), (0)::numeric)) * (100)::numeric), 1) AS share_in_archetype,
    sum(d.rel_w) AS votes_w,
    round(((sum(d.rel_w) / NULLIF(sum(sum(d.rel_w)) OVER (PARTITION BY d.dim, d.k), (0)::numeric)) * (100)::numeric), 1) AS share_in_archetype_w
   FROM ((d JOIN people p ON ((p.id = d.person_id)))
     LEFT JOIN role_tag_def td ON (((d.dim = 'tag'::text) AND (td.id = d.k))))
  GROUP BY d.dim, d.k, td.label, d.person_id, p.name;

create or replace view mart.cross_region_demand as
 SELECT t.cat AS version, COALESCE((t.work ->> 'region'::text), '?'::text) AS work_region, COALESCE(p.region, '?'::text) AS actor_region,
    c.person_id, p.name, count(*) AS votes, count(DISTINCT v.user_id) AS users, sum(v.rel_w) AS votes_w
   FROM ((((mart.votes_human v
     JOIN candidates c ON ((c.id = v.candidate_id)))
     JOIN roles r ON ((r.id = c.role_id)))
     JOIN topics t ON ((t.id = r.topic_id)))
     LEFT JOIN people p ON ((p.id = c.person_id)))
  WHERE ((NOT is_test_user(v.user_id)) AND (t.cat = ANY (ARRAY['us2k'::text, 'k2us'::text, 'k2cn'::text, 'k2jp'::text, 'k2'::text, 'jp2k'::text])))
  GROUP BY t.cat, (t.work ->> 'region'::text), p.region, c.person_id, p.name;

create or replace view mart.segment_role_pref as
 SELECT r.id AS role_id, t.title, r.ch, c.id AS candidate_id, c.name AS actor,
    COALESCE(pp.age_band, '?'::text) AS age_band, COALESCE(pp.gender_self, '?'::text) AS gender, COALESCE(pp.region_self, '?'::text) AS region,
    count(*) AS votes, sum(v.rel_w) AS votes_w
   FROM ((((mart.votes_human v
     JOIN profile_private pp ON (((pp.user_id = v.user_id) AND (pp.stats_at IS NOT NULL))))
     JOIN candidates c ON ((c.id = v.candidate_id)))
     JOIN roles r ON ((r.id = c.role_id)))
     JOIN topics t ON ((t.id = r.topic_id)))
  WHERE (NOT is_test_user(v.user_id))
  GROUP BY r.id, t.title, r.ch, c.id, c.name, pp.age_band, pp.gender_self, pp.region_self;

create or replace view mart.taste_segment_pref as
 WITH v AS (
         SELECT v_1.user_id, v_1.role_id, v_1.candidate_id, v_1.rel_w
           FROM mart.votes_human v_1
          WHERE (NOT is_test_user(v_1.user_id))
        ), top AS (
         SELECT DISTINCT ON (x.role_id) x.role_id, x.candidate_id
           FROM ( SELECT v_1.role_id, v_1.candidate_id, count(*) AS n FROM v v_1 GROUP BY v_1.role_id, v_1.candidate_id) x
          ORDER BY x.role_id, x.n DESC
        ), u AS (
         SELECT v_1.user_id, count(*) AS n, avg(((v_1.candidate_id = top.candidate_id))::integer) AS main_rate
           FROM (v v_1 JOIN top ON ((top.role_id = v_1.role_id)))
          GROUP BY v_1.user_id
         HAVING (count(*) >= 5)
        ), seg AS (
         SELECT u.user_id,
                CASE WHEN (u.main_rate >= 0.6) THEN '대세형'::text WHEN (u.main_rate >= 0.3) THEN '균형형'::text ELSE '개성형'::text END AS segment
           FROM u
        )
 SELECT s.segment, r.id AS role_id, t.title, r.ch, c.id AS candidate_id, c.name AS actor,
    count(*) AS votes, count(DISTINCT v.user_id) AS users, sum(v.rel_w) AS votes_w
   FROM ((((v JOIN seg s ON ((s.user_id = v.user_id)))
     JOIN candidates c ON ((c.id = v.candidate_id)))
     JOIN roles r ON ((r.id = v.role_id)))
     JOIN topics t ON ((t.id = r.topic_id)))
  GROUP BY s.segment, r.id, t.title, r.ch, c.id, c.name;

update mart.catalog set note = coalesce(note,'') || ' / 12/14부터 *_w 칸: 일관성 검사에서 답이 자주 바뀐 응답자 표는 0.5'
 where name in ('role_pref_daily','actor_archetype_fit','cross_region_demand','segment_role_pref','taste_segment_pref');
