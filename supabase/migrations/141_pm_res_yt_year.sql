-- 사건 예측마다 정산 기준 문구(ref.res)를 화면에 보여 주도록 pm_feed가 'res'를 돌려줌
-- 서버 정의를 기준으로 한 줄만 바꿈(다른 세션의 수정을 덮지 않게)
do $$ declare d text := pg_get_functiondef('public.pm_feed'::regproc); begin
  if position('''res''' in d) > 0 then return; end if;
  d := replace(d, '''now'', m.ref->''now'',', '''now'', m.ref->''now'', ''res'', m.ref->>''res'',');
  if position('''res''' in d) = 0 then raise exception 'pm_feed anchor missing'; end if;
  execute d; end $$;

-- 유튜브 2026 연말 결산 예측 2건(12/1 David 승인). 수동 정산(ref.manual), 마감 12/2 18:00 KST
insert into pm_market(kind, q, la, lb, ref, status, closes_at, resolve_at)
select 'ev', x.q, '예', '아니오', jsonb_build_object('key','ev:'||md5(x.q),'kw','[]'::jsonb,'any','[]'::jsonb,'manual',true,
  'res','유튜브 공식 블로그(한국)의 2026 연말 결산 발표로 정산, 마감 전에 발표되면 그 뒤 예측은 무효, 연말까지 발표가 없으면 전부 돌려줌','src','https://blog.youtube/intl/ko-kr/culture-and-trends/'),
  'open', '2026-12-02 09:00+00', '2027-01-01 00:00+00'
from (values ('2026 유튜브 한국 인기 주제에 한국 드라마나 영화가 3편 이상 들어갈까?'),('케이팝 데몬 헌터스가 2년 연속 유튜브 한국 인기 주제에 오를까?')) x(q)
where not exists (select 1 from pm_market where q = x.q);
insert into pm_tick(market_id, pa, n) select id, 0.5, 0 from pm_market m where q in ('2026 유튜브 한국 인기 주제에 한국 드라마나 영화가 3편 이상 들어갈까?','케이팝 데몬 헌터스가 2년 연속 유튜브 한국 인기 주제에 오를까?')
  and not exists (select 1 from pm_tick t where t.market_id = m.id);
