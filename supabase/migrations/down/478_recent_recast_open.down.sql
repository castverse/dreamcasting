-- 478 되돌리기: 재혼 황후 투표를 다시 숨김(표와 후보는 남음)
update public.topics set opens_at = '2099-01-01 00:00:00+00', closes_at = '2099-01-15 00:00:00+00', auto = auto || '{"status":"pending"}'::jsonb where id = 'rhh';
-- 넷플릭스 초안을 2년 넘은 작품으로 되돌리려면 342의 ott_draft_todo를 다시 실행
-- 재혼 황후 후보는 12/23 뒤에 자동 추천으로 생긴 줄이라 백업에 예전 값이 없음(적용 때 0표). 처음 추천으로 돌아가려면 recommend를 다시 부름
