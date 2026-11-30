-- 120 작품 상세 후보 목록: 이번 투표 세트에서 빠졌고(in_set=false) 표도 없는 후보는 숨김. 표 받은 후보는 결과 기록을 위해 남김
do $$ declare d text := pg_get_functiondef('public.topic_tally(text)'::regprocedure); n text;
begin
  n := replace(d, '  where r.topic_id = tid
', '  where r.topic_id = tid and (coalesce(c.in_set, true) or exists (select 1 from votes v2 where v2.candidate_id = c.id))
');
  if n = d then raise exception 'topic_tally 패치 위치를 못 찾음'; end if;
  execute n;
end $$;
