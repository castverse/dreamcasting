-- 258 되돌리기: cron과 함수를 없애고, 지운 후보를 되살림(backup.candidates_purged는 기록으로 남김)
select cron.unschedule('dc-purge-draft-cands');
drop function if exists public.purge_hidden_draft_cands(boolean);
insert into public.candidates
  select (p).* from (select row(b.*)::public.candidates p from (
    select id, role_id, name, proposed_by, created_at, person_id, blurb, blurb_at, pitch, kind, pick, pick_why, in_set, pool_id, pick_src
    from backup.candidates_purged) b) z
  on conflict (id) do nothing;
