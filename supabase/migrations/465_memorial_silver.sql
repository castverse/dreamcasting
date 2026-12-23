-- 465: 고인 예우 3단계(12/23 David 승인: 은빛 기록, "별세", 고인이 연기한 배역의 투표는 문구를 바꿔 계속)
-- 1) memorial_list(): 작은 얼굴에 은색 테와 생몰년을 붙이기 위한 목록(번호, 이름, 태어난 해, 별세한 해). 모두 공개 사실
-- 2) 고인은 새 배역의 후보로 올리지 않음(add_candidate, candidates 트리거. 공식 발표 배우는 예외)
-- 3) amap_path: "뜻밖의 배우"로 고인을 고르지 않음(직접 고르거나 사이를 잇는 배우로는 그대로 나옴)
-- 4) died_check: 별세일 두 출처(위키데이터, TMDB)가 다르거나 한쪽에만 있을 때 확인 대기. deathsync만 씀
create table if not exists died_check(person_id bigint primary key references people(id) on delete cascade, wd date, tmdb date, status text not null default 'wait' check (status in ('wait','ok','no')), at timestamptz not null default now());
alter table died_check enable row level security;
revoke all on died_check from anon, authenticated;

create or replace function memorial_list() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_array(p.id, p.name, coalesce(extract(year from p.birth)::int, nullif(substring(p.profile->>'birthday' from '^\d{4}'), '')::int), extract(year from p.died)::int) order by p.id), '[]')
  from people p where p.died is not null and p.merged_into is null and not coalesce(p.blocked, false)
    and not exists (select 1 from person_screen s where s.person_id = p.id and s.status = 'hidden') and not exists (select 1 from likeness_optout l where l.name = p.name) $$;
revoke all on function memorial_list() from public;
grant execute on function memorial_list() to anon, authenticated, service_role;

create or replace function trg_cand_died() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(new.in_set, true) and coalesce(new.pick_why, '') not like '%공식 발표%'
     and exists (select 1 from people p where p.id = new.person_id and p.died is not null) then new.in_set := false; end if;
  return new;
end $$;
revoke all on function trg_cand_died() from public, anon, authenticated;
drop trigger if exists zz_cand_died on candidates;
create trigger zz_cand_died before insert or update of in_set, person_id on candidates for each row execute function trg_cand_died();

-- 지금 서버에 있는 정의에서 한 줄씩만 바꿈
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.add_candidate'::regproc);
  n := replace(d, $a$  if _cand_minor(rid, p_id) then$a$, $b$  if exists(select 1 from people where id = p_id and died is not null) then raise exception '새 배역의 후보로 올리지 않는 배우예요'; end if;
  if _cand_minor(rid, p_id) then$b$);
  if n = d then raise exception 'add_candidate: 자리를 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.amap_path'::regproc);
  n := replace(d, $a$from amap_node n where n.person_id not in (select b from n2)$a$, $b$from amap_node n where not n.died and n.person_id not in (select b from n2)$b$);
  if n = d then raise exception 'amap_path: 자리를 찾지 못함'; end if;
  execute n;
  -- 5) VS 한판에서 고인을 맞붙이지 않음(원작 대 새 얼굴, 역대 배역 대결)
  d := pg_get_functiondef('public.vs_special'::regproc);
  n := replace(d, $a$and r.orig is not null and r.stage in ('dream','rumor')$a$, $b$and r.orig is not null and not exists (select 1 from people q where q.id = r.orig_pid and q.died is not null) and r.stage in ('dream','rumor')$b$);
  if n = d then raise exception 'vs_special: 자리를 찾지 못함'; end if;
  execute n;
  d := pg_get_functiondef('public.vs_legacy'::regproc);
  n := replace(d, $a$and x.profile is not null and y.profile is not null$a$, $b$and x.profile is not null and y.profile is not null and not exists (select 1 from people q where q.tmdb_id in (x.tmdb_person, y.tmdb_person) and q.died is not null)$b$);
  if n = d then raise exception 'vs_legacy: 자리를 찾지 못함'; end if;
  execute n;
end $do$;
