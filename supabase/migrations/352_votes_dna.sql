-- 12/17 David: 처음 온 사람이 표 9개를 내면 그 표로 캐스팅 DNA 리포트를 만듦.
-- 화면이 기기에 남긴 (배역, 고른 후보) 목록을 받아 onb_set과 같은 모양(배역 유형, 후보 연기 결, 인기, 원작 거리)으로 돌려줌.
-- 공개 데이터만(배역 유형, 후보 공개 정보). 다른 사람의 표나 득표는 돌려주지 않음.
create or replace function public.votes_dna(p_rids bigint[], p_cids bigint[])
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with v as (
    select x.rid, x.cid from unnest(p_rids[1:30], p_cids[1:30]) as x(rid, cid) where x.rid is not null and x.cid is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object('rid', r.id, 'ch', r.ch, 'orig', r.orig, 'rtype', r.rtype, 'tid', t.id, 'title', t.title, 'cat', t.cat,
      'pick', pc.name,
      'cands', (select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name,
          'gap', (select e->>'orig_gap' from jsonb_array_elements(coalesce(rc.card->'cands','[]'::jsonb)) e where (e->>'id')::bigint = c.id limit 1),
          'pop', (select max(p.pop) from cast_pool p where p.name = c.name)) || coalesce(public._onb_actor(c.person_id), '{}'::jsonb))
        from candidates c where c.role_id = r.id and (c.in_set or c.id = v.cid)))), '[]'::jsonb)
  from v join roles r on r.id = v.rid join topics t on t.id = r.topic_id join candidates pc on pc.id = v.cid and pc.role_id = r.id
  left join role_card rc on rc.role_id = r.id
$$;
revoke all on function public.votes_dna(bigint[], bigint[]) from public;
grant execute on function public.votes_dna(bigint[], bigint[]) to anon, authenticated;
