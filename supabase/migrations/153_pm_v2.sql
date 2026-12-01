-- 153 촉 탭 v2(예측 시장형 화면): 내 촉 상세, 촉 순위, 방금 들어온 촉
create or replace function public.pm_mine()
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select jsonb_build_object(
    'bets', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'q', m.q, 'title', t.title, 'ch', ro.ch,
       'pick', case when b.side='a' then coalesce(ca.name, m.la) else coalesce(cb.name, m.lb) end,
       'side', b.side, 'odds', b.odds, 'img', case when b.side='a' then m.ia else m.ib end, 'status', m.status,
       'pa_now', (select case when sum(stake) > 0 then round(100.0 * sum(stake) filter (where side = b.side) / sum(stake)) else 50 end from pm_bet where market_id = m.id),
       'pa_then', coalesce((select round(case when b.side='a' then tk.pa else 1 - tk.pa end * 100) from pm_tick tk where tk.market_id = m.id and tk.at <= b.created_at order by tk.at desc limit 1), 50),
       'stake', b.stake, 'result', b.result, 'payout', b.payout, 'closes_at', m.closes_at, 'resolve_at', m.resolve_at) order by b.created_at desc)
      from (select * from pm_bet where user_id = auth.uid() order by created_at desc limit 60) b join pm_market m on m.id = b.market_id left join topics t on t.id = m.topic_id left join roles ro on ro.id = m.role_id
      left join candidates ca on ca.id = m.a left join candidates cb on cb.id = m.b), '[]'::jsonb),
    'hit', (select count(*) filter (where result='win') from pm_bet where user_id = auth.uid()),
    'done', (select count(*) filter (where result in ('win','lose')) from pm_bet where user_id = auth.uid()),
    'won', (select coalesce(sum(payout) filter (where result='win'), 0) from pm_bet where user_id = auth.uid()))
$function$;

create or replace function public.pm_rank(days int default 7) returns jsonb language sql stable security definer set search_path to 'public' as $$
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

create or replace function public.pm_recent(mid bigint) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nick', p.nickname, 'side', b.side, 'stake', b.stake, 'at', b.created_at) order by b.created_at desc), '[]'::jsonb)
  from (select * from pm_bet where market_id = mid order by created_at desc limit 6) b join profiles p on p.id = b.user_id
$$;

grant execute on function public.pm_rank(int), public.pm_recent(bigint) to anon, authenticated;
