-- 155 배역 유형 16(4축 W/C, L/D, M/P, G/A)으로 나눈 배우 필모. Edge Function rtype이 TMDB 출연작과 줄거리를 보고 채움
create table if not exists film_type (
  person_id bigint not null references people(id), wkey text not null, title text, year int, ch text, poster text,
  code text check (code ~ '^[WC][LD][MP][GA]$'), src text, at timestamptz default now(), primary key (person_id, wkey));
alter table film_type enable row level security;
create policy "film_type read" on film_type for select using (true);

create table if not exists film_type_run (person_id bigint primary key references people(id), at timestamptz default now(), n int, note text);
alter table film_type_run enable row level security;

create or replace function public.actor_types(pid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  with f as (select * from film_type where person_id = pid and code is not null),
  c as (select code, count(*) n from f group by code),
  t as (select code from c order by n desc, code limit 1)
  select jsonb_build_object(
    'n', (select count(*) from f),
    'run', (select jsonb_build_object('at', r.at, 'note', r.note) from film_type_run r where r.person_id = pid),
    'by', coalesce((select jsonb_object_agg(code, n) from c), '{}'::jsonb),
    'top', (select code from t),
    'axes', jsonb_build_array(
      (select round(100.0 * count(*) filter (where substr(code,1,1) = 'W') / nullif(count(*),0)) from f),
      (select round(100.0 * count(*) filter (where substr(code,2,1) = 'L') / nullif(count(*),0)) from f),
      (select round(100.0 * count(*) filter (where substr(code,3,1) = 'M') / nullif(count(*),0)) from f),
      (select round(100.0 * count(*) filter (where substr(code,4,1) = 'G') / nullif(count(*),0)) from f)),
    'roles', coalesce((select jsonb_agg(jsonb_build_object('title', title, 'year', year, 'ch', ch, 'poster', poster, 'code', code) order by year desc nulls last)
      from f where code = (select code from t)), '[]'::jsonb))
$$;
grant execute on function public.actor_types(bigint) to anon, authenticated;

-- rtype 함수가 다음에 분석할 배우: 팬으로 지정된 배우 중 아직 분석하지 않았거나 30일이 지난 배우
create or replace function public.rtype_targets(n int default 5) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('pid', p.id, 'name', p.name, 'tmdb', p.tmdb_id)), '[]'::jsonb) from (
    select p.id, p.name, p.tmdb_id, count(f.user_id) fans from people p join fan_follows f on f.person_id = p.id
    left join film_type_run r on r.person_id = p.id
    where p.tmdb_id is not null and (r.at is null or r.at < now() - interval '30 days')
    group by p.id order by fans desc limit greatest(1, least($1, 20))) p
$$;
revoke execute on function public.rtype_targets(int) from public, anon, authenticated;
grant execute on function public.rtype_targets(int) to service_role;
