-- 513 10년 기준을 채운 실화 판을 승인 대기로 저절로 옮김 (12/30 PT David "응"). 공개는 여전히 운영자가 승인
create or replace function public.bio_release()
 returns integer language plpgsql security definer set search_path to 'public'
as $function$
declare n integer;
begin
  if not exists (select 1 from topics where auto->>'status' = 'excluded' and cat = 'bio'
      and auto->'hide'->>'reason' = 'remake_recent' and not topic_remake_recent(cat, work, auto)) then return 0; end if;
  perform backup_table('topics', $c$auto->>'status' = 'excluded'$c$);
  update topics set auto = (auto - 'hide') || jsonb_build_object('status', 'pending', 'unhid', auto->'hide', 'unhid_by', 'bio_release', 'unhid_at', now())
   where auto->>'status' = 'excluded' and cat = 'bio' and auto->'hide'->>'reason' = 'remake_recent' and not topic_remake_recent(cat, work, auto);
  get diagnostics n = row_count;
  return n;
end $function$;
revoke all on function public.bio_release() from public, anon, authenticated;

-- 매일 도는 정리 묶음(dc-m-cleanup, 20:03 UTC)에 한 단계 더함. 옮길 판이 없으면 아무 일도 하지 않음
create or replace function public._job_cleanup()
 returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  perform _job_try('purge_expired', 'select public.dc_purge_expired()');
  perform _job_try('waitlist_purge', 'select public.waitlist_purge()');
  perform _job_try('saved_guest_purge', 'select public.saved_guest_purge(200)');
  perform _job_try('bio_release', 'select public.bio_release()');
  if extract(dow from now() at time zone 'UTC') = 1 then perform _job_try('purge_hidden_draft_cands', 'select public.purge_hidden_draft_cands()'); end if;
end $function$;
