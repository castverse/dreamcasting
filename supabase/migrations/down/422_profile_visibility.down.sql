-- 422 되돌리기. 이미 고른 공개, 비공개 값은 그대로 두고, 고른 시각(vis_at)도 지우지 않음(칸을 없애려면 David 확인 뒤)
drop function if exists public.profile_vis_set(boolean);
