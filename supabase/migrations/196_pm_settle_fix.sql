-- 12/7: pm_settle의 지역 변수 win과 vs_log.win 열 이름이 겹쳐 VS 촉 정산에서 "column reference win is ambiguous" 오류.
-- 12/5 14시(UTC)부터 정산과 pm_feed(촉 목록)가 모두 400으로 멈췄음. 변수를 wside로 바꾸고 vs_log.win을 명시. 반영 직후 밀린 225건 정산.
do $$ declare d text := pg_get_functiondef('public.pm_settle'::regproc); begin
d := replace(d, ' win text;', ' wside text;');
d := replace(d, 'win := case when (xa - ma)', 'wside := case when (xa - ma)');
d := replace(d, 'if b.side = win then', 'if b.side = wside then');
d := replace(d, 'filter (where win = m.a), count(*) filter (where win = m.b)', 'filter (where vs_log.win = m.a), count(*) filter (where vs_log.win = m.b)');
d := replace(d, 'and not bad and win is not null', 'and not bad and vs_log.win is not null');
execute d; end $$;
