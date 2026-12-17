-- 12/16 David: 배우 페이지(앵커)에서 그 배우가 나오는 VS 대결, 촉, 리그로 바로 가기. 없으면 각 화면 첫 페이지로
-- vs: vs_pair와 같은 모양(그 배우가 a), pm: 그 배우가 걸린 열린 촉 중 가장 먼저 마감, league: 이번 라운드 영입 시장에 있는지
drop function if exists public.actor_links(int);
create or replace function public.actor_links(p_pid bigint) returns jsonb language sql stable security definer set search_path = public as $$
with me as (select c.id cid, c.name, c.role_id rid from candidates c where c.person_id = p_pid and c.in_set and role_open(c.role_id)),
vs as (select me.cid, me.name, me.rid, o.id oid, o.name oname, r.ch, r.orig, t.id tid, t.title, t.cat
       from me join roles r on r.id = me.rid and r.slot is not null join topics t on t.id = r.topic_id
       join lateral (select o.id, o.name from candidates o where o.role_id = me.rid and o.in_set and o.id <> me.cid and coalesce(o.person_id,-1) <> p_pid order by random() limit 1) o on true
       order by random() limit 1),
pm as (select m.id from pm_market m where m.status = 'open' and (m.closes_at is null or m.closes_at > now())
       and ((m.kind in ('role','vs') and (m.a in (select cid from me) or m.b in (select cid from me)))
         or (m.kind = 'hx' and (m.ref->>'pa' = p_pid::text or m.ref->>'pb' = p_pid::text)))
       order by m.closes_at nulls last limit 1)
select jsonb_build_object(
 'vs', (select jsonb_build_object('a',jsonb_build_object('name',name,'candidate_id',cid),'b',jsonb_build_object('name',oname,'candidate_id',oid),'n',0,'ch',ch,
        'pk','role:'||rid||':'||least(cid,oid)||':'||greatest(cid,oid),'pm',null,'cat',cat,'rid',rid,'tid',tid,'orig',orig,'title',title) from vs),
 'pm', (select id from pm),
 'league', exists(select 1 from fl_price f where f.person_id = p_pid and f.round = (select max(round) from fl_price)))
$$;
grant execute on function public.actor_links(bigint) to anon, authenticated;
