-- 12/1 전체 QA에서 서버에 직접 반영한 수정 기록
-- 1) dc-blurb-daily: 없는 작업(dc-buzz-d...)에서 인증 헤더를 읽다가 매일 401. dc-blurb-daily-1의 헤더를 쓰도록
select cron.alter_job(j.jobid, command := format($f$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/blurb', headers:=jsonb_build_object('Content-Type','application/json','Authorization', (select substring(command from 'Bearer [A-Za-z0-9_.-]+') from cron.job where jobname='dc-blurb-daily-1')), body:='{"limit":80}'::jsonb, timeout_milliseconds:=150000)$f$)) from cron.job j where j.jobname='dc-blurb-daily';
-- 2) dc-watch-daily: 유튜브 검색 할당량(하루 검색 수) 초과로 yt-daily와 겹쳐 실패. 카카오 동영상 검색이 유튜브 주소를 함께 주므로 유튜브 검색을 14회에서 8회로
select cron.alter_job(jobid, command := replace(command, '"yq":14', '"yq":8')) from cron.job where jobname='dc-watch-daily';
-- 3) 제목 검색이 엉뚱한 포스터를 잡은 판 이미지 교정(검수 끝난 값이라 updated_at을 먼 미래로)
update tmdb_cache set url='https://image.tmdb.org/t/p/w342/tqiDHyR3YoIq4h0taoodUwp78Uz.jpg', updated_at='2099-01-01' where k='w:BLUE LOCK';
update tmdb_cache set url='https://image.tmdb.org/t/p/w342/ehl2Du38qbg9M2cqfoVPUKgVDTy.jpg', updated_at='2099-01-01' where k='w:LOOK BACK';
update tmdb_cache set url='https://image.tmdb.org/t/p/w342/nkDtqLGG7J7L7YoodfCSWFUT65l.jpg', updated_at='2099-01-01' where k='w:Tokyo Ghoul';
update topics set work = work || '{"tmdb_id":131041,"media":"tv"}'::jsonb where id='aua137822' and not (work ? 'tmdb_id');
