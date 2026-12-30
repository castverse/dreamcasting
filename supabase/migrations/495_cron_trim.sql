-- 12/29 David 요청(불필요한 예약 점검): 할 일이 거의 없는데 자주 도는 것만 줄임. 지운 작업 없음
-- 성우 가려내기: 남은 사람 0명. 새로 들어온 배우만 보면 되므로 하루 4번에서 1번
select cron.alter_job((select jobid from cron.job where jobname = 'dc-voicescan'), schedule := '25 16 * * *');
-- 제작 중 작품 초안: 3주 동안 하루 한 번 돌아 승인된 판 1개. 다른 초안 작업이 도는 수요일 한 번으로
select cron.alter_job((select jobid from cron.job where jobname = 'dc-prodgen-daily'), schedule := '37 5 * * 3');
-- 출연 기록 다시 받기: 30일에 한 바퀴면 되므로 매시에서 2시간마다
select cron.alter_job((select jobid from cron.job where jobname = 'dc-ingest-credits'), schedule := '9 */2 * * *');
