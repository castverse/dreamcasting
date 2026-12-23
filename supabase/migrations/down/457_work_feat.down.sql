-- 457 되돌리기. 458을 먼저 되돌릴 것(amap_build가 이 표를 읽음). 모은 것은 공개 데이터라 다시 받을 수 있음
drop function if exists public.feat_seed(), public.feat_todo(text, int), public.feat_tmdb_put(jsonb), public.feat_award_put(bigint[], boolean, jsonb), public.feat_box_next(int), public.feat_box_put(date, jsonb);
drop table if exists public.work_award, public.work_feat, public.feat_person, public.kobis_peak, public.feat_box_day;
