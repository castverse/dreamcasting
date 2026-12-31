drop trigger if exists sns_gate on public.sns_post;
drop function if exists public._sns_gate(), public.sns_checked(bigint, jsonb), public.sns_plan_today(boolean, date), public.sns_days(int);
drop function if exists public._sns_fact(text, jsonb), public._sns_src_n(jsonb);
-- sns_auto_put, sns_sweep, _job_sns는 backup.fndefs_20261231_sns에 저장한 정의(def)로 다시 만듦. 표 sns_plan, sns_meme, sns_day는 남겨 둠
