-- 235 배우 페이지 "투표 중" 레이스: 이번 투표 세트(in_set)에 든 후보만 (12/9 David: 이준기 도깨비 미국판 김신 역이 투표 중으로 보였는데 VS 한판에 없었음)
-- 열린 판은 in_set 후보만, 끝난 판은 in_set이거나 표를 받은 후보만(120 작품 상세 규칙과 같게). 후보 수(field)도 같은 규칙으로 셈
create or replace function public.person_page(pid bigint)
 returns jsonb language sql stable security definer set search_path to 'public'
as $function$
  with cand0 as (
    select c.id cid, c.role_id, r.topic_id, t.title, t.cat, r.ch, r.stage, r.actor, c.in_set,
      coalesce((select sum(v.weight) from votes v where v.candidate_id = c.id), 0)::int as votes,
      (t.closed_at is null and t.closes_at > now() and r.stage in ('dream','rumor')) as open, t.closes_at, can_see(t.id) seen
    from candidates c join roles r on r.id = c.role_id join topics t on t.id = r.topic_id where c.person_id = pid
  ), cand as (
    select * from cand0 where case when open then in_set else (in_set or votes > 0) end
  ), board as (
    select cd.*,
      (select v2.votes from (select c2.id, coalesce(sum(v.weight),0)::int votes from candidates c2 left join votes v on v.candidate_id = c2.id where c2.role_id = cd.role_id group by c2.id) v2 order by v2.votes desc limit 1) as top_votes,
      1 + (select count(*) from (select c2.id, coalesce(sum(v.weight),0)::int votes from candidates c2 left join votes v on v.candidate_id = c2.id where c2.role_id = cd.role_id group by c2.id) v3 where v3.votes > cd.votes)::int as rank,
      (select count(*) from candidates c4 where c4.role_id = cd.role_id and (c4.in_set or exists(select 1 from votes v where v.candidate_id = c4.id)))::int as field,
      (select sum(v.weight) from votes v where v.role_id = cd.role_id)::int as role_total
    from cand cd
  )
  select jsonb_build_object(
    'person', (select jsonb_build_object('id', p.id, 'name', p.name, 'tmdb_id', p.tmdb_id, 'aliases', p.aliases, 'fans', p.fans, 'profile', p.profile, 'profile_at', p.profile_at, 'ig', p.ig) from people p where p.id = pid),
    'races', coalesce((select jsonb_agg(jsonb_build_object('cid', cid, 'role_id', role_id, 'topic_id', topic_id, 'title', title, 'cat', cat, 'ch', ch, 'stage', stage, 'seen', seen,
       'votes', case when seen then votes end, 'top', case when seen then coalesce(top_votes,0) end, 'rank', case when seen then rank end, 'field', field,
       'total', case when seen then coalesce(role_total,0) end, 'open', open, 'closes_at', closes_at, 'gap', case when seen then greatest(coalesce(top_votes,0) - votes, 0) end) order by open desc, rank, votes desc) from board), '[]'::jsonb),
    'cast', coalesce((select jsonb_agg(jsonb_build_object('topic_id', r.topic_id, 'title', t.title, 'ch', r.ch, 'stage', r.stage)) from roles r join topics t on t.id = r.topic_id where r.person_id = pid and r.stage in ('cast','airing')), '[]'::jsonb),
    'sheet_mentions', (select count(*)::int from sheets s, jsonb_each(s.picks) e
        where (e.value ? 'c' and (e.value->>'c')::bigint in (select id from candidates where person_id = pid))
           or (e.value ? 'n' and e.value->>'n' in (select name from people where id = pid union select unnest(aliases) from people where id = pid))),
    'posts', (select count(*)::int from fan_posts where person_id = pid and not hidden)
  ) $function$;
