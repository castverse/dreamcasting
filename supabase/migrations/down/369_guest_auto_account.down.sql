-- 369 되돌리기: 촉 순위와 리그 순위를 저장 여부와 상관없이 예전대로
create or replace function public.pm_rank(days integer default 7)
returns jsonb language sql stable security definer set search_path = public as $$
  with s as (
    select b.user_id, count(*) filter (where b.result = 'win') hit, count(*) done, coalesce(sum(b.payout) filter (where b.result = 'win'), 0) won
    from pm_bet b join pm_market m on m.id = b.market_id
    where b.result in ('win','lose') and m.resolve_at > now() - make_interval(days => greatest(1, least(days, 90)))
    group by b.user_id),
  r as (select s.*, rank() over (order by hit desc, (hit::numeric / done) desc, won desc) rk from s where done >= 2)
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('rk', r.rk, 'nick', p.nickname, 'hit', r.hit, 'done', r.done) order by r.rk)
      from (select * from r order by rk limit 10) r join profiles p on p.id = r.user_id), '[]'::jsonb),
    'me', (select jsonb_build_object('rk', r.rk, 'hit', r.hit, 'done', r.done) from r where r.user_id = auth.uid()),
    'n', (select count(*) from r))
$$;
create or replace function public.fl_board(lim integer default 20)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('rank', b.rk, 'nickname', p.nickname, 'pts', b.pts, 'fans', b.fans, 'me', b.user_id = auth.uid()) order by b.rk, p.nickname), '[]'::jsonb)
  from (select * from fl_rank(fl_round()) order by rk limit least(greatest(lim, 1), 50)) b join profiles p on p.id = b.user_id
$$;
