-- 12/7 David: 더미와 봇 데이터 표시와 출시 전 일괄 삭제, 판매용 집계 층(mart)
-- 1) 테스트 표시: profiles.test_tag. .test 도메인 이메일로 만든 계정은 프로필이 생길 때 자동으로 'qa'. 비로그인 QA 기록은 sid가 'qa_'로 시작
alter table public.profiles add column if not exists test_tag text;
create or replace function public.tag_test_profile() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.test_tag is null and exists (select 1 from auth.users u where u.id = new.id and u.email like '%.test') then new.test_tag := 'qa'; end if;
  return new;
end $$;
drop trigger if exists tag_test_profile on public.profiles;
create trigger tag_test_profile before insert on public.profiles for each row execute function public.tag_test_profile();
update public.profiles p set test_tag = 'qa' from auth.users u where u.id = p.id and u.email like '%.test' and p.test_tag is null;

create or replace function public.is_test_user(uid uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select uid is not null and (exists (select 1 from profiles where id = uid and test_tag is not null) or exists (select 1 from auth.users where id = uid and email like '%.test')) $$;

-- 2) 출시 직전(또는 필요할 때) 테스트 데이터 일괄 삭제. 서비스 권한으로만 실행(select purge_test_data())
create or replace function public.purge_test_data() returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ids uuid[]; r jsonb := '{}'::jsonb; n int;
begin
  select coalesce(array_agg(id), '{}') into ids from auth.users u where u.email like '%.test' or exists (select 1 from profiles p where p.id = u.id and p.test_tag is not null);
  r := r || jsonb_build_object('users', cardinality(ids));
  -- 지우지 않고 남길 콘텐츠의 작성자 표시만 비움(외래 키가 삭제를 막는 곳)
  update topics set created_by = null where created_by = any(ids);
  update roles set credit = null where credit = any(ids);
  update candidates set proposed_by = null where proposed_by = any(ids);
  update invite_use set inviter = null where inviter = any(ids);
  delete from invite_code where owner = any(ids);
  delete from x_polls where user_id = any(ids);
  delete from ux_device where user_id = any(ids);
  -- 외래 키가 없는 행동 기록
  delete from events where user_id = any(ids) or sid like 'qa\_%'; get diagnostics n = row_count; r := r || jsonb_build_object('events', n);
  delete from vs_log where user_id = any(ids) or sid like 'qa\_%'; get diagnostics n = row_count; r := r || jsonb_build_object('vs_log', n);
  delete from bug_report where user_id = any(ids);
  -- 계정 삭제(표, 댓글, 촉, 팬 활동 등은 외래 키로 함께 지워짐)
  delete from auth.users where id = any(ids); get diagnostics n = row_count; r := r || jsonb_build_object('deleted_users', n);
  -- 일별 득표 스냅숏을 남은 표로 다시 계산
  delete from tally_daily;
  insert into tally_daily(role_id, day, candidate_id, votes)
    select c.role_id, d.day, c.id, coalesce((select sum(v.weight) from votes v where v.candidate_id = c.id and v.created_at::date <= d.day), 0)
    from candidates c join lateral (select generate_series(coalesce((select min(created_at)::date from votes v2 where v2.role_id = c.role_id), current_date), current_date, '1 day')::date as day) d on true
    where exists (select 1 from votes v3 where v3.role_id = c.role_id);
  get diagnostics n = row_count; r := r || jsonb_build_object('tally_rows', n);
  -- 캐시된 숫자 다시 계산
  update topics t set wants = (select count(*) from topic_wants w where w.topic_id = t.id);
  update people pp set fans = (select count(*) from fan_follows f where f.person_id = pp.id) where pp.fans is distinct from (select count(*) from fan_follows f where f.person_id = pp.id);
  return r;
end $$;
revoke all on function public.purge_test_data() from public, anon, authenticated;

-- 3) 판매용 집계 층(mart). 테스트 계정 제외, 외부 제공 시 집계 단위 인원 k(기본 50)명 미만은 감춤(개인정보처리방침과 같은 기준)
create schema if not exists mart;
revoke all on schema mart from public, anon, authenticated;

create or replace view mart.role_pref_daily as
with v as (select v.* from votes v where not public.is_test_user(v.user_id))
select d.day, t.id topic_id, t.title, t.cat, r.id role_id, r.ch, c.id candidate_id, c.person_id, c.name actor,
  count(*) filter (where v.created_at::date = d.day) votes_new,
  count(*) votes_cum,
  (select count(*) from v v2 where v2.role_id = r.id and v2.created_at::date <= d.day) voters_role
from (select distinct created_at::date as day from v) d
join v on v.created_at::date <= d.day
join candidates c on c.id = v.candidate_id join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
group by d.day, t.id, t.title, t.cat, r.id, r.ch, c.id, c.person_id, c.name;

create or replace view mart.actor_weekly as
with w as (select date_trunc('week', x)::date wk from generate_series(now() - interval '26 weeks', now(), '1 week') x),
rv as (select date_trunc('week', v.created_at)::date wk, c.person_id, v.user_id from votes v join candidates c on c.id = v.candidate_id where c.person_id is not null and not public.is_test_user(v.user_id)),
vw as (select date_trunc('week', l.at)::date wk, c.person_id, 1 win, 0 lose, l.user_id, l.sid from vs_log l join candidates c on c.id = l.win where l.kind = 'role' and not l.bad and c.person_id is not null and not public.is_test_user(l.user_id) and coalesce(l.sid,'') not like 'qa\_%'
       union all select date_trunc('week', l.at)::date, c.person_id, 0, 1, l.user_id, l.sid from vs_log l join candidates c on c.id = l.lose where l.kind = 'role' and not l.bad and c.person_id is not null and not public.is_test_user(l.user_id) and coalesce(l.sid,'') not like 'qa\_%'),
ff as (select date_trunc('week', created_at)::date wk, person_id, user_id from fan_follows where not public.is_test_user(user_id)),
cf as (select date_trunc('week', at)::date wk, substr(tg, 3)::bigint person_id, coalesce(user_id::text, voter) who from cf_vote where tg ~ '^p:[0-9]+$' and not public.is_test_user(user_id)),
hx as (select date_trunc('week', day)::date wk, ref::bigint person_id, avg(idx) idx from hype_day where kind = 'p' and ref ~ '^[0-9]+$' group by 1, 2)
select w.wk week, p.id person_id, p.name, p.tmdb_id, p.qid,
  (select count(*) from rv where rv.wk = w.wk and rv.person_id = p.id) role_votes,
  (select coalesce(sum(win),0) from vw where vw.wk = w.wk and vw.person_id = p.id) vs_wins,
  (select coalesce(sum(lose),0) from vw where vw.wk = w.wk and vw.person_id = p.id) vs_losses,
  (select count(*) from ff where ff.wk = w.wk and ff.person_id = p.id) new_fans,
  (select count(*) from cf where cf.wk = w.wk and cf.person_id = p.id) cf_votes,
  (select round(idx::numeric, 1) from hx where hx.wk = w.wk and hx.person_id = p.id) hype_idx,
  (select count(distinct who) from (select user_id::text who from rv where rv.wk = w.wk and rv.person_id = p.id
     union select coalesce(user_id::text, sid) from vw where vw.wk = w.wk and vw.person_id = p.id
     union select user_id::text from ff where ff.wk = w.wk and ff.person_id = p.id
     union select who from cf where cf.wk = w.wk and cf.person_id = p.id) u) users
from w cross join people p
where exists (select 1 from rv where rv.person_id = p.id) or exists (select 1 from vw where vw.person_id = p.id) or exists (select 1 from ff where ff.person_id = p.id) or exists (select 1 from cf where cf.person_id = p.id);

create or replace view mart.cf_fit as
select substr(v.tg, 3)::bigint person_id, p.name, v.cat_id product, c.label, count(*) votes, count(distinct coalesce(v.user_id::text, v.voter)) users,
  round(count(*)::numeric / nullif(sum(count(*)) over (partition by v.tg), 0) * 100, 1) share_pct
from cf_vote v join people p on p.id = substr(v.tg, 3)::bigint left join cf_cat c on c.id = v.cat_id
where v.tg ~ '^p:[0-9]+$' and not public.is_test_user(v.user_id)
group by v.tg, p.name, v.cat_id, c.label;

-- 연령대, 성별, 지역별 선호: 통계 활용에 동의한 사람만
create or replace view mart.segment_role_pref as
select r.id role_id, t.title, r.ch, c.id candidate_id, c.name actor, coalesce(pp.age_band, '?') age_band, coalesce(pp.gender_self, '?') gender, coalesce(pp.region_self, '?') region, count(*) votes
from votes v join profile_private pp on pp.user_id = v.user_id and pp.stats_at is not null
join candidates c on c.id = v.candidate_id join roles r on r.id = c.role_id join topics t on t.id = r.topic_id
where not public.is_test_user(v.user_id)
group by r.id, t.title, r.ch, c.id, c.name, pp.age_band, pp.gender_self, pp.region_self;

create table if not exists mart.catalog(name text primary key, title text, grain text, measures text, k_col text, note text);
insert into mart.catalog values
 ('role_pref_daily', '배역별 배우 선호 추이', '날짜 x 배역 x 후보', '그날 새 표, 누적 표, 배역 누적 투표자', 'voters_role', '현재 표 기준(표를 바꾼 이력은 events에)'),
 ('actor_weekly', '배우 주간 팬심 지표', '주 x 배우', '배역 표, VS 승패, 새 팬, 상상 CF 표, 화제성 지수 평균, 참여 인원', 'users', 'TMDB, Wikidata id로 외부 데이터와 연결'),
 ('cf_fit', '배우와 제품 궁합(상상 CF)', '배우 x 제품 분류', '표, 참여 인원, 배우 안 비중', 'users', '광고 모델 리포트 근거'),
 ('segment_role_pref', '연령대, 성별, 지역별 배역 선호', '배역 x 후보 x 연령대 x 성별 x 지역', '표', 'votes', '통계 활용 동의자만. 칸 단위로 k명 미만 감춤')
on conflict (name) do update set title = excluded.title, grain = excluded.grain, measures = excluded.measures, k_col = excluded.k_col, note = excluded.note;

-- 관리자 내려받기: k명 미만 칸은 빼고 돌려줌(내부 검토용 k=1도 가능)
create or replace function public.mart_export(ds text, k int default 50, lim int default 5000)
returns jsonb language plpgsql security definer set search_path to 'public', 'mart' as $$
declare kc text; q text; out jsonb;
begin
  perform admin_check();
  select k_col into kc from mart.catalog where name = ds;
  if kc is null then raise exception '없는 데이터 세트예요'; end if;
  q := format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from (select * from mart.%I where %I >= %s limit %s) x', ds, kc, greatest(k, 1), least(greatest(lim, 1), 50000));
  execute q into out;
  return jsonb_build_object('ds', ds, 'k', k, 'rows', out, 'catalog', (select to_jsonb(c) from mart.catalog c where c.name = ds));
end $$;
grant execute on function public.mart_export(text, int, int) to authenticated;
create or replace function public.mart_catalog() returns jsonb language sql stable security definer set search_path to 'public', 'mart' as $$
  select coalesce(jsonb_agg(to_jsonb(c) order by c.name), '[]'::jsonb) from mart.catalog c where exists (select 1 from profiles where id = auth.uid() and is_admin) $$;
grant execute on function public.mart_catalog() to authenticated;
