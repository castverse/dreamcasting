-- 12/3 이야기 탭: 여러 판에 올라온 근거 한마디와 토론(공개방, 첫 글만)을 최근순으로
create or replace function public.talk_feed(lim int default 20)
returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x order by (x->>'at') desc),'[]'::jsonb) from (
    select jsonb_build_object('id',c.id,'tid',c.topic_id,'title',t.title,'poster',coalesce(t.work->>'poster',''),
      'ch',ro.ch,'cand',ca.name,'cpid',ca.person_id,'body',left(c.body,200),'up',c.up,'nick',p.nickname,'at',c.created_at,
      'replies',(select count(*) from thread_comments r where r.parent_id=c.id and not r.deleted and not r.hidden)) x
    from thread_comments c join topics t on t.id=c.topic_id left join profiles p on p.id=c.user_id
      left join roles ro on ro.id=c.role_id left join candidates ca on ca.id=c.cand_id
    where c.parent_id is null and not c.deleted and not c.hidden and c.ckey='00000000000000000000000000000000'
      and (t.opens_at is null or t.opens_at<=now())
    order by c.created_at desc limit least(greatest(lim,1),40)) q
$$;
grant execute on function public.talk_feed(int) to anon, authenticated;
