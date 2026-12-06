-- 12/6: 내 촉 지난 결과 복기용. 두 쪽 이름과 사진, 최종 수치(va, vb), 이긴 쪽(win), 판 주소(topic_id)를 함께 돌려줌
-- 배역 촉은 pm_market에 수치를 남기지 않으므로 votes에서 지금 득표를 셈
create or replace function public.pm_mine()
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  select jsonb_build_object(
    'bets', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'q', m.q, 'title', t.title, 'ch', ro.ch,
       'pick', case when b.side='a' then coalesce(ca.name, m.la) else coalesce(cb.name, m.lb) end,
       'side', b.side, 'odds', b.odds, 'img', case when b.side='a' then m.ia else m.ib end, 'status', m.status,
       'na', coalesce(ca.name, m.la), 'nb', coalesce(cb.name, m.lb), 'ia', m.ia, 'ib', m.ib,
       'topic_id', m.topic_id, 'win', m.win, 'settled_at', m.settled_at, 'ref', m.ref,
       'va', case when m.kind = 'role' and b.result is not null then (select count(*) from votes v where v.role_id = m.role_id and v.candidate_id = m.a) else m.va end,
       'vb', case when m.kind = 'role' and b.result is not null then (select count(*) from votes v where v.role_id = m.role_id and v.candidate_id = m.b) else m.vb end,
       'pa_now', (select case when sum(stake) > 0 then round(100.0 * sum(stake) filter (where side = b.side) / sum(stake)) else 50 end from pm_bet where market_id = m.id),
       'pa_then', coalesce((select round(case when b.side='a' then tk.pa else 1 - tk.pa end * 100) from pm_tick tk where tk.market_id = m.id and tk.at <= b.created_at order by tk.at desc limit 1), 50),
       'stake', b.stake, 'result', b.result, 'payout', b.payout, 'closes_at', m.closes_at, 'resolve_at', m.resolve_at) order by b.created_at desc)
      from (select * from pm_bet where user_id = auth.uid() order by created_at desc limit 60) b join pm_market m on m.id = b.market_id left join topics t on t.id = m.topic_id left join roles ro on ro.id = m.role_id
      left join candidates ca on ca.id = m.a left join candidates cb on cb.id = m.b), '[]'::jsonb),
    'hit', (select count(*) filter (where result='win') from pm_bet where user_id = auth.uid()),
    'done', (select count(*) filter (where result in ('win','lose')) from pm_bet where user_id = auth.uid()),
    'won', (select coalesce(sum(payout) filter (where result='win'), 0) from pm_bet where user_id = auth.uid()))
$function$;
