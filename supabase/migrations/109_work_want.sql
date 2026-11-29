-- 아직 판이 없는 화제작에 "판 열어 주세요" 요청. 운영자가 초안을 고를 때 수요 근거로 씀
create table if not exists public.work_want(user_id uuid not null, wkey text not null check (wkey ~ '^(tv|movie):[0-9]{1,9}$'), at timestamptz not null default now(), primary key (user_id, wkey));
alter table public.work_want enable row level security;
create or replace function public.work_want_toggle(wk text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := me(); on_ boolean;
begin
  if wk !~ '^(tv|movie):[0-9]{1,9}$' then raise exception '작품 정보가 올바르지 않아요'; end if;
  if exists (select 1 from work_want where user_id = u and wkey = wk) then delete from work_want where user_id = u and wkey = wk; on_ := false;
  else insert into work_want(user_id, wkey) values (u, wk); on_ := true; end if;
  return jsonb_build_object('on', on_, 'n', (select count(*) from work_want where wkey = wk));
end $$;
create or replace function public.work_want_get(wk text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', (select count(*) from work_want where wkey = wk), 'on', auth.uid() is not null and exists (select 1 from work_want where wkey = wk and user_id = auth.uid())) $$;
grant execute on function public.work_want_toggle(text) to authenticated;
grant execute on function public.work_want_get(text) to anon, authenticated;
