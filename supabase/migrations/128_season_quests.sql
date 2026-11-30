-- 128 시즌 퀘스트(게임 레이어): 매주(시즌) 새로 생기는 할 일 5개. 다 하면 포인트를 받음(현금 가치 없음, award의 ref로 한 번만)
create or replace function public.quest_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); n int := season_no(now()); s0 timestamptz := season_starts(season_no(now())); sm jsonb;
  vs int; chok int; team int; social int;
begin
  if u is null then return null; end if;
  sm := season_me(n);
  select count(*) into vs from vs_log where user_id = u and at >= s0;
  select count(*) into chok from pm_bet where user_id = u and created_at >= s0;
  select count(*) into team from fl_pick where user_id = u and round = fl_round() and dropped_at is null;
  select (select count(*) from user_follow where follower = u and created_at >= s0) + (select count(*) from league_member where user_id = u and joined_at >= s0) into social;
  return jsonb_build_object('no', n, 'closes', season_starts(n) + interval '4 days', 'items', jsonb_build_array(
    jsonb_build_object('k', 'pick', 'title', '시즌 판 배역 모두 고르기', 'cur', coalesce((sm->>'picked')::int, 0), 'goal', greatest(coalesce((sm->>'roles')::int, 1), 1), 'reward', 30, 'go', '#season'),
    jsonb_build_object('k', 'vs', 'title', '1:1 대결 20번 하기', 'cur', least(vs, 20), 'goal', 20, 'reward', 20, 'go', '#vs'),
    jsonb_build_object('k', 'chok', 'title', '촉 한 번 걸기', 'cur', least(chok, 1), 'goal', 1, 'reward', 10, 'go', '#pm'),
    jsonb_build_object('k', 'team', 'title', '판타지 리그 팀 5명 채우기', 'cur', least(team, 5), 'goal', 5, 'reward', 20, 'go', 'mgr'),
    jsonb_build_object('k', 'social', 'title', '안목 팔로우하거나 친구 리그 들어가기', 'cur', least(social, 1), 'goal', 1, 'reward', 10, 'go', 'dir')),
    'done', (select coalesce(jsonb_agg(ref), '[]'::jsonb) from point_log where user_id = u and ref like 'quest:' || n || ':%'));
end $$;
grant execute on function public.quest_list() to authenticated;

create or replace function public.quest_claim(k text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u uuid := auth.uid(); q jsonb; it jsonb; got int; n int := season_no(now());
begin
  if u is null or not exists (select 1 from profiles where id = u) then raise exception '로그인이 필요해요'; end if;
  q := quest_list();
  select x into it from jsonb_array_elements(q->'items') x where x->>'k' = k;
  if it is null then raise exception '그런 퀘스트가 없어요'; end if;
  if (it->>'cur')::int < (it->>'goal')::int then raise exception '아직 다 하지 않았어요'; end if;
  got := award(u, (it->>'reward')::int, '시즌 퀘스트: ' || (it->>'title'), 'quest:' || n || ':' || k);
  if got = 0 then raise exception '이미 받았어요'; end if;
  return jsonb_build_object('got', got, 'points', (select points from profiles where id = u));
end $$;
grant execute on function public.quest_claim(text) to authenticated;
