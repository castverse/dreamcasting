-- 리그 점수 계산이 배우마다 표 전체를 읽지 않게 색인 네 개를 더함
create index if not exists votes_cand_at on public.votes(candidate_id, created_at);
create index if not exists votes_archive_cand_at on public.votes_archive(candidate_id, created_at);
create index if not exists vs_log_win_at on public.vs_log(win, at) where kind = 'role';
create index if not exists fan_follows_person_at on public.fan_follows(person_id, created_at);
