-- 후보를 다시 모두 숨김(지우지 않음). 고치기 전 줄은 backup.candidates_<적용 시각>
update public.candidates set in_set = false where role_id in (93,94,95);
