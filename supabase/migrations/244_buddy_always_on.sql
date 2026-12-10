-- 12/9 David: 짝꿍은 외부 AI 연결과 상관없이 항상 일함. 외부 AI는 보조 채널(추천이 있는 배역만 먼저 보여 줌)
-- 짝꿍을 쉬게 하던 _ext_agent_on 호출 10곳을 _buddy_paused(지금은 항상 false, 나중에 유저가 직접 쉬게 할 때 씀)로 바꿈
create or replace function public._buddy_paused(uid uuid) returns boolean language sql stable as $$ select false $$;
do $$ declare f record; d text; begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prokind='f' and p.proname in ('my_addcands','ai_inbox','buddy_now','buddy_rumor_alerts','my_ai_hints','my_agents','buddy_take','buddy_ctx_lite','my_ai_cands','buddy_prefetch')
  loop
    d := replace(pg_get_functiondef(f.oid), '_ext_agent_on(', '_buddy_paused(');
    execute d;
  end loop;
end $$;
-- 추천함도 말풍선처럼 외부 AI 추천을 먼저
do $$ declare d text; begin
  d := pg_get_functiondef('public.ai_inbox'::regproc);
  d := replace(d, 'or not _buddy_paused(p.owner)) order by p.role_id, p.created_at desc', 'or not _buddy_paused(p.owner)) order by p.role_id, (a.provider = ''house''), p.created_at desc');
  execute d;
end $$;
