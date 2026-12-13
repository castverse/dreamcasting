-- 299 (12/12 David): 운영자 화면 탐색 큐레이션 줄 성적. 줄마다 보임(세션), 누름, 누른 판에서 같은 세션 안에 표까지 간 비율
create or replace function public.admin_shelf(p_days int default 14) returns jsonb language plpgsql security definer stable set search_path to 'public' as $f$
begin
  perform admin_check();
  return (with v as (select meta->>'s' s, count(distinct sid) n from ux_events where kind='shelf_view' and created_at > now() - make_interval(days => p_days) and sid not like 'qa_%' group by 1),
   c as (select e.meta->>'s' s, e.sid, e.topic_id, e.created_at from ux_events e where e.kind='shelf_click' and e.created_at > now() - make_interval(days => p_days) and e.sid not like 'qa_%'),
   cc as (select c.s, count(*) clicks, count(distinct c.sid) csid,
     count(*) filter (where exists (select 1 from ux_events x where x.sid=c.sid and x.kind='vote_done' and x.topic_id=c.topic_id and x.created_at between c.created_at and c.created_at + interval '30 minutes')) voted from c group by c.s)
   select coalesce(jsonb_agg(jsonb_build_object('s', coalesce(v.s, cc.s), 'views', coalesce(v.n,0), 'clicks', coalesce(cc.clicks,0), 'click_sessions', coalesce(cc.csid,0), 'voted', coalesce(cc.voted,0)) order by coalesce(v.n,0) desc), '[]'::jsonb)
   from v full join cc on cc.s = v.s);
end $f$;
revoke all on function public.admin_shelf(int) from public;
grant execute on function public.admin_shelf(int) to authenticated;
