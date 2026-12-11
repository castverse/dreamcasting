-- 258 (12/10 밤, 이슈 #1 David 승인 "주 1회 정리 함수로 삭제", David가 지켜보는 세션에서 적용)
-- 매일 초안 검토가 숨긴(in_set=false) wild 후보 중 아래를 모두 만족하는 행만 지움
--   판이 공개 전 초안(auto.status pending 또는 excluded), pick wild, 표 0(votes, votes_archive 모두),
--   다른 표에서 쓰지 않음(pm_market, agent_picks, director_picks, duel_votes, tally_daily, debates, comments, market_outcomes, thread_comments)
-- 지우기 전에 backup.candidates_purged에 행 전체를 남겨 언제든 되살릴 수 있음
-- classic, buzz 등 다른 이유로 숨긴 후보와 반려(rejected) 판은 건드리지 않음
-- 실행: 매주 월요일 18:23 UTC cron dc-purge-draft-cands (서버 안에서 돌아 연결 도구 확인 질문 없음)

create schema if not exists backup;
create table if not exists backup.candidates_purged (like public.candidates);
alter table backup.candidates_purged add column if not exists purged_at timestamptz default now();

create or replace function public.purge_hidden_draft_cands(p_dry boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare ids bigint[]; n int := 0;
begin
  select coalesce(array_agg(c.id order by c.id), '{}') into ids
  from candidates c
  join roles r on r.id = c.role_id
  join topics t on t.id = r.topic_id
  where c.in_set = false
    and c.pick = 'wild'
    and t.auto->>'status' in ('pending', 'excluded')
    and not exists (select 1 from votes v where v.candidate_id = c.id)
    and not exists (select 1 from votes_archive v where v.candidate_id = c.id)
    and not exists (select 1 from pm_market m where c.id in (m.a, m.b))
    and not exists (select 1 from agent_picks a where a.candidate_id = c.id)
    and not exists (select 1 from director_picks d where d.candidate_id = c.id)
    and not exists (select 1 from duel_votes d where c.id in (d.a, d.b, d.winner))
    and not exists (select 1 from tally_daily d where d.candidate_id = c.id)
    and not exists (select 1 from debates d where c.id in (d.a_cand, d.b_cand))
    and not exists (select 1 from comments x where x.pick = c.id)
    and not exists (select 1 from market_outcomes x where x.candidate_id = c.id)
    and not exists (select 1 from thread_comments x where x.cand_id = c.id);
  if p_dry or cardinality(ids) = 0 then
    return jsonb_build_object('dry', p_dry, 'n', cardinality(ids), 'ids', to_jsonb(ids));
  end if;
  insert into backup.candidates_purged select c.*, now() from candidates c where c.id = any(ids);
  delete from candidates where id = any(ids);
  get diagnostics n = row_count;
  return jsonb_build_object('dry', false, 'n', n, 'ids', to_jsonb(ids));
end;
$function$;
revoke execute on function public.purge_hidden_draft_cands(boolean) from public, anon, authenticated;

select cron.schedule('dc-purge-draft-cands', '23 18 * * 1', $c$select purge_hidden_draft_cands()$c$);
