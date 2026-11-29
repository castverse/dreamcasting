-- 작품 찾기 속도: 제목 정규화와 글자 조각을 저장 열로 미리 계산하고 GIN 인덱스로 후보를 먼저 거름(8초에서 0.1초 아래로)
alter table public.ip_work add column if not exists s_n text generated always as (dc_norm(title)) stored;
alter table public.ip_work add column if not exists s_ne text generated always as (dc_norm(title_en)) stored;
alter table public.ip_work add column if not exists s_b text[] generated always as (dc_bi(title) || dc_bi(title_en)) stored;
alter table public.ip_work add column if not exists s_u text[] generated always as (dc_uni(title)) stored;
create index if not exists ip_work_s_b on public.ip_work using gin (s_b);
create index if not exists ip_work_s_u on public.ip_work using gin (s_u);
-- work_search 본문은 데이터베이스의 현재 정의를 따름(pg_get_functiondef('work_search'::regproc)로 확인)
