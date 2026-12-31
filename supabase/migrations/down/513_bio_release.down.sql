create or replace function public._job_cleanup()
 returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  perform _job_try('purge_expired', 'select public.dc_purge_expired()');
  perform _job_try('waitlist_purge', 'select public.waitlist_purge()');
  perform _job_try('saved_guest_purge', 'select public.saved_guest_purge(200)');
  if extract(dow from now() at time zone 'UTC') = 1 then perform _job_try('purge_hidden_draft_cands', 'select public.purge_hidden_draft_cands()'); end if;
end $function$;
drop function if exists public.bio_release();
-- 이미 옮긴 판도 되돌리려면(아직 승인 전인 것만)
update public.topics set auto = (auto - 'unhid' - 'unhid_by' - 'unhid_at') || jsonb_build_object('status', 'excluded', 'hide', auto->'unhid')
 where auto->>'status' = 'pending' and auto->>'unhid_by' = 'bio_release' and auto ? 'unhid';
