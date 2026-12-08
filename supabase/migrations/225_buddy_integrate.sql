-- 12/8 통합: 우리 짝꿍(house) 마무리
-- 1) 유저 선택지는 처음엔 Gemini만(David: 성능을 보고 바꾸거나 선택권). Claude는 서버 대체 호출과 관리자 비교용으로만 남김
update buddy_models set enabled = false where id = 'claude';
-- 2) my_agents: model 돌려줌(화면의 "모델 Gemini" 표시)
create or replace function public.my_agents() returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'name', a.name, 'provider', a.provider, 'avatar', a.avatar, 'model', coalesce(a.model, case when a.provider = 'house' then (select id from buddy_models where is_default limit 1) end), 'created_at', a.created_at,
    'connected', a.provider = 'house' or exists(select 1 from agent_tokens t where t.agent_id = a.id and not t.revoked and t.expires_at > now()),
    'last_used', (select max(last_used) from agent_tokens t where t.agent_id = a.id),
    'acts', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]') from (select jsonb_build_object('tool', tool, 'target', target, 'at', created_at) x from agent_acts where agent_id = a.id order by created_at desc limit 20) z),
    'score', agent_score(a.id)) order by (a.provider = 'house'), a.created_at), '[]'::jsonb)
  from agents a where a.owner = me() and a.revoked_at is null $function$;
-- 3) 팀 성적의 AI 도움 표는 첫 추천 시각(first_at) 기준, 4) 말풍선은 외부 AI 추천을 우리 짝꿍보다 앞에
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.agent_score'::regproc);
  n := replace(d, 'and v.created_at >= p.created_at', 'and v.created_at >= coalesce(p.first_at, p.created_at)');
  if n <> d then execute n; end if;
  d := pg_get_functiondef('public.my_ai_hints'::regproc);
  n := replace(replace(d, 'order by p.role_id, p.created_at desc', 'order by p.role_id, (a.provider = ''house''), p.created_at desc'),
               'order by p.market_id, p.created_at desc', 'order by p.market_id, (a.provider = ''house''), p.created_at desc');
  if n <> d then execute n; end if;
end $$;
