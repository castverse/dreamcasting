-- 210 (12/8): prodgen이 읽고 건너뛴 제작 중 작품(오리지널, 남은 배역 없음)을 30일 동안 다시 AI로 읽지 않게 기록
create table if not exists prod_seen(
  tmdb_id bigint primary key,
  media text not null,
  why text,
  at timestamptz not null default now()
);
alter table prod_seen enable row level security;
-- 제작 중 작품 자동 초안: 매일 한 번(초안은 판 승인 탭에서 승인해야 공개)
select cron.schedule('dc-prodgen-daily', '37 22 * * *', $c$select net.http_post(url:='https://dnzcvbidppzaogtmwamc.supabase.co/functions/v1/prodgen', headers:=jsonb_build_object('Content-Type','application/json','Authorization',(select substring(command from 'Bearer [A-Za-z0-9._-]+') from cron.job where jobname='dc-recommend-w0')), body:='{"n":3}'::jsonb, timeout_milliseconds:=150000)$c$);
