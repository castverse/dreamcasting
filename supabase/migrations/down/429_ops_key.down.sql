-- 429 되돌리기: 예약 작업 명령을 저장해 둔 것으로(열쇠가 든 것만. 429 뒤에 명령을 고친 작업이 있으면 되돌린 뒤 다시 고칠 것)
-- 먼저 서버 함수를 입장 확인이 없는 이전 판으로 되돌린 뒤에 실행할 것
do $$
declare r record;
begin
  for r in select j.jobid, b.command from cron.job j join backup.cron_job_429 b on b.jobid = j.jobid and b.jobname = j.jobname
    where j.command like '%x-buddy-key%' and b.command not like '%x-buddy-key%'
  loop perform cron.alter_job(r.jobid, command := r.command); end loop;
end $$;
-- ott_draft_kick은 열쇠를 더 보내기만 하므로 그대로 둬도 됨
