-- 인스타그램 프로필 링크(castverse.app/now)가 최근에 올린 글의 투표를 찾음. 이미 공개된 글의 배역 번호만 돌려줌(12/29 David)
create or replace function public.sns_latest(p_ch text default 'instagram') returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', p.id, 'rid', r.id, 'tid', r.topic_id)
  from (select id, topic_id, title, src, posted_at from sns_post
        where channel = p_ch and kind = 'post' and status = 'posted' and topic_id is not null
        order by posted_at desc nulls last limit 10) p
  join topics t on t.id = p.topic_id
  join roles r on r.topic_id = p.topic_id
    and case when p.src->>'role' ~ '^[0-9]{1,15}$' then r.id = (p.src->>'role')::bigint else p.title = t.title || ', ' || r.ch end
  where topic_open(t.id)
    and coalesce(r.stage, '') not in ('cast', 'actor')
    and exists (select 1 from candidates c where c.role_id = r.id and coalesce(c.in_set, true))
  order by p.posted_at desc nulls last, r.id limit 1
$$;
revoke all on function public.sns_latest(text) from public;
grant execute on function public.sns_latest(text) to anon, authenticated, service_role;
