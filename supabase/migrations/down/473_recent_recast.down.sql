-- 473 되돌리기. 표 백업은 backup._log에서 topics, roles, app_config 20261226 줄
-- 규칙만 다시 켜려면: update app_config set v = '{"block2y":true,"block_k2":true,"block_bio":true}' where k = 'recent_origin';
update public.app_config set v = '{"block2y":true,"block_k2":true,"block_bio":true}' where k = 'recent_origin';
update public.topics set opens_at = '2099-01-01 00:00:00+00', closes_at = '2099-01-15 00:00:00+00',
  auto = (auto - 'unhid') || jsonb_build_object('status', 'excluded', 'hide', auto->'unhid')
 where auto ? 'unhid' and auto->>'status' in ('pending', 'approved') and closed_at is null;
-- 재혼 황후의 배역과 종류까지 되돌릴 때(그사이 받은 표는 남음)
update public.roles set stage = 'airing', actor = orig, orig = null, orig_pid = null where topic_id = 'rhh' and stage = 'dream' and orig is not null;
update public.topics set cat = 'wn', info = '알파타르트 웹소설, 네이버시리즈', src_medium = '웹소설' where id = 'rhh';
-- cs_match는 305 뒤 정의에서 '원작 출연 배우' 블록만 빼면 됨(그대로 두어도 문제없음)
-- 473 뒤에 새로 만들거나 승인한 최근 작품은 여기서 숨기지 않음. 필요하면 topic_recent_hide로 따로 숨길 것
