create or replace function public.topic_tally(tid text)
 returns table(candidate_id bigint, role_id bigint, name text, proposer text, votes integer)
 language plpgsql security definer set search_path to 'public'
as $f$
begin
  perform api_quota_hit('topic_tally');
  return query select * from _topic_tally_raw(tid);
end;
$f$;
