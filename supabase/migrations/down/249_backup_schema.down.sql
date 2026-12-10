-- 249 되돌리기: backup_table 함수만 지움. backup 스키마와 그 안의 백업 표는 남김(백업을 지우는 것은 C 사업)
drop function if exists public.backup_table(text, text);
