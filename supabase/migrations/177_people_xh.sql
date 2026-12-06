-- 12/5: X에 물어보기 글에 두 배우의 공식 X 계정을 언급(@)하기 위한 계정 칸. 사진은 넣지 않음(11/26 X 방침 유지)
alter table public.people add column if not exists xh text, add column if not exists xh_at timestamptz;
