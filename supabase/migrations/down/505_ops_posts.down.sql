-- 505 되돌리기: 이번에 올린 운영팀 글만 숨김(지우지 않음)
update thread_comments set deleted=true where user_id='d438bd7d-6c17-4dea-8ee3-8cc06cd6bf64' and id between 140 and 180;
