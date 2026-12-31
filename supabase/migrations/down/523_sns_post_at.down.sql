-- 예전 함수 정의로. post_at 칸은 남겨 둠(값이 있어도 예전 함수는 보지 않음). 먼저 기다리는 승인 글을 draft로 돌릴 것(아니면 바로 올라감)
update sns_post set status = 'draft', approved_at = null where status = 'approved' and post_at > now();
do $$ declare x record; begin for x in select def from backup.fndefs_20261231_postat loop execute x.def; end loop; end $$;
drop function if exists sns_plan_open(date[]);
