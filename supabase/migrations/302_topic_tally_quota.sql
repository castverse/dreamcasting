-- 302 (12/13 David 승인): 판 득표 집계 topic_tally 하루 상한을 계정당 1,500회로(기본 600). 판을 많이 여는 이용자가 막히지 않게. IP 기준은 기본 1,500 그대로
create or replace function public.topic_tally(tid text)
 returns table(candidate_id bigint, role_id bigint, name text, proposer text, votes integer)
 language plpgsql security definer set search_path to 'public'
as $f$
begin
  perform api_quota_hit('topic_tally', 1500, 1500);
  return query select * from _topic_tally_raw(tid);
end;
$f$;
