-- 271 (12/11 David): 작품 광고(상상 CF) 대결에서 작품과 광고 종류마다 패러디 광고 카피 한 줄. AI(Edge Function parody)가 미리 만들어 저장, 화면은 cf_parody_get으로 읽기만
create table if not exists public.cf_parody (
  tg text not null, cat_id text not null, txt text not null, model text, at timestamptz not null default now(), hidden boolean not null default false,
  primary key (tg, cat_id));
alter table public.cf_parody enable row level security;

create or replace function public.cf_parody_get(tg text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(p.cat_id, p.txt), '{}'::jsonb) from cf_parody p where p.tg = cf_parody_get.tg and not p.hidden
$$;
grant execute on function public.cf_parody_get(text) to anon, authenticated;

-- 아직 카피가 없는 열린 판 작품(작품 하나에 한 번), 서버 전용
create or replace function public.cf_parody_todo(n int default 8) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  with w as (
    select distinct on (tg) tg, t.title, t.work
    from (select t.*, 'w:' || coalesce(t.work->>'media', case when t.work->>'kind' = '영화' then 'movie' else 'tv' end) || ':' || (t.work->>'tmdb_id') tg
          from topics t where t.work ? 'tmdb_id' and coalesce(t.opens_at, now()) <= now() and (t.closes_at is null or t.closes_at > now())) t
    order by tg, t.created_at desc
  ), need as (
    select w.tg, w.title, w.work, array(select c.id from unnest(cf_opts(w.tg)) i join cf_cat c on c.id = i and c.tg_only is null where not exists (select 1 from cf_parody p where p.tg = w.tg and p.cat_id = c.id)) ids
    from w
  )
  select coalesce(jsonb_agg(jsonb_build_object('tg', n.tg, 'title', n.title, 'year', n.work->>'year', 'kind', n.work->>'kind', 'genres', n.work->'genres',
      'overview', left(coalesce(n.work->>'overview', ''), 400),
      'opts', (select jsonb_agg(jsonb_build_object('id', c.id, 'label', c.label)) from cf_cat c where c.id = any(n.ids)))), '[]'::jsonb) into r
  from (select * from need where cardinality(ids) > 0 limit greatest(1, least(n, 20))) n;
  return r;
end $$;
revoke all on function public.cf_parody_todo(int) from public, anon, authenticated;

create or replace function public.cf_parody_put(items jsonb, p_model text) returns int
language plpgsql security definer set search_path = public as $$
declare k int;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'forbidden'; end if;
  insert into cf_parody(tg, cat_id, txt, model)
  select x->>'tg', x->>'cat', left(x->>'txt', 60), p_model from jsonb_array_elements(coalesce(items, '[]')) x
  where coalesce(x->>'txt', '') <> '' and exists (select 1 from cf_cat c where c.id = x->>'cat')
  on conflict (tg, cat_id) do nothing;
  get diagnostics k = row_count; return k;
end $$;
revoke all on function public.cf_parody_put(jsonb, text) from public, anon, authenticated;

-- cron(서버에 별도 실행): 10분마다 8편씩, 채울 게 없으면 AI 호출 없이 끝남
-- select cron.schedule('dc-parody','*/10 * * * *', $$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/parody', headers:=jsonb_build_object('Content-Type','application/json','x-buddy-key',(select v from ops_secret where k='buddy_wake')), body:='{"n":8}'::jsonb, timeout_milliseconds:=140000)$$);
