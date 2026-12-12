-- 12/11 실화 캐스팅(bio) 판 권역을 intl로. 그동안 else 'kr'로 떨어져 dc_qa_gate가
-- 할리우드 후보를 "권역 밖"으로 보고 in_set에서 빼 버렸음(더 울프 오브 월 스트리트 조던 벨포트 역 후보 0명).
create or replace function public.dc_cat_region(cat text) returns text language sql immutable as $$
  select case cat when 'k2us' then 'intl' when 'bio' then 'intl' when 'k2cn' then 'cn' when 'k2tw' then 'tw' when 'k2hk' then 'hk' when 'k2jp' then 'jp' else 'kr' end
$$;
-- 서버에서 함께 한 데이터 보정(파일로 다시 돌리지 않음): 열린 bio 판 7개 배역에 gate 조건을 통과하는 후보를
-- 배역당 6명까지 in_set=true로 되돌림(기존 in_set 먼저, classic 아닌 pick 먼저, 오래된 순).
