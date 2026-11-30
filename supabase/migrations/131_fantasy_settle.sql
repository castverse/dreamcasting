-- 131 판타지 리그 라운드 종료 보상(임시값, 포인트 체계 시뮬레이션 뒤 조정 예정)
-- 1위 300P, 상위 10%(5명 채운 팀 기준, 올림) 150P, 5명 채워 완주 30P. 기록은 fl_honor(배지 표시용). 매일 도는 dc_round_tick 끝에서 지난 라운드를 한 번만 정산
create table if not exists public.fl_honor (
  round int not null, user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('win','top','finish')), rank int not null, pts int not null,
  created_at timestamptz not null default now(), primary key (round, user_id)
);
alter table public.fl_honor enable row level security;
create policy "public read" on public.fl_honor for select using (true);

create or replace function public.fl_settle(r int) returns int language plpgsql security definer set search_path to 'public' as $$
declare n int; cut int; x record; k text; amt int; c int := 0;
begin
  if now() < fl_starts(r + 1) then return 0; end if;
  if exists (select 1 from fl_honor where round = r) then return 0; end if;
  select count(*) into n from fl_rank(r);
  if n = 0 then return 0; end if;
  cut := greatest(1, ceil(n * 0.1)::int);
  for x in select * from fl_rank(r) order by rk loop
    k := case when x.rk = 1 then 'win' when x.rk <= cut then 'top' else 'finish' end;
    amt := case k when 'win' then 300 when 'top' then 150 else 30 end;
    insert into fl_honor(round, user_id, kind, rank, pts) values (r, x.user_id, k, x.rk, x.pts) on conflict do nothing;
    perform award(x.user_id, amt, '판타지 캐스팅 리그 라운드 ' || r || case k when 'win' then ' 우승' when 'top' then ' 상위 10%' else ' 완주' end, 'fl:' || r);
    c := c + 1;
  end loop;
  return c;
end $$;
revoke execute on function public.fl_settle(int) from public, anon, authenticated;

create or replace function public.fl_settle_due() returns int language sql security definer set search_path to 'public' as $$
  select coalesce(sum(fl_settle(r)), 0)::int from generate_series(1, fl_round() - 1) r
$$;
revoke execute on function public.fl_settle_due() from public, anon, authenticated;

create or replace function public.fl_honors(nick text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('round', h.round, 'kind', h.kind, 'rank', h.rank, 'pts', h.pts) order by h.round desc), '[]'::jsonb)
  from fl_honor h join profiles p on p.id = h.user_id where p.nickname = nick
$$;
grant execute on function public.fl_honors(text) to anon, authenticated;

-- dc_round_tick 끝에 정산 한 줄 추가(이미 있으면 건너뜀)
do $$
declare d text := pg_get_functiondef('public.dc_round_tick(integer)'::regprocedure); old text := '  return jsonb_build_object(''settled'', settled, ''opened'', opened);';
begin
  if position('fl_settle_due' in d) > 0 then return; end if;
  if position(old in d) = 0 then raise exception 'dc_round_tick 끝부분을 찾지 못함'; end if;
  execute replace(d, old, '  perform fl_settle_due();' || chr(10) || old);
end $$;
