-- 12/5: X 공유 때 인용할 배우 본인 글. xid는 X 사용자 id, xq는 인용할 글 주소, xq_at은 확인 시각(3일 캐시). Edge Function xh가 X API(비밀값 X_BEARER)로 채움
alter table public.people add column if not exists xid text, add column if not exists xq text, add column if not exists xq_at timestamptz;
