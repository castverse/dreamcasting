-- 149 광장 밖 트렌드(주간 리포트)와 배우 "지금 화제"
-- 바깥 신호는 buzz_cards(넷플릭스 Top 10, Trakt, 유튜브 30일 조회수, 스트리밍 방영)를 그대로 씀

-- 주간 리포트의 광장 밖 트렌드: 지금 바깥에서 뜨는 작품과 그 작품 판의 이번 시즌 광장 표 수
create or replace function outside_trend(n int) returns jsonb language sql stable security definer set search_path = public as $$
  with b as (select x, ord from jsonb_array_elements(buzz_cards(10)) with ordinality t(x, ord)),
  sv as (select ro.topic_id, count(*) v from season_votes(n) s join roles ro on ro.id = s.role_id group by 1),
  pr as (select topic_id, rank() over (order by v desc) rk, v from sv)
  select coalesce(jsonb_agg(jsonb_build_object('rank', b.ord, 'title', b.x->>'title', 'poster', b.x->>'poster', 'tid', b.x->>'tid',
      'kr', b.x->'kr', 'gl', b.x->'gl', 'tt', b.x->'tt', 'yt', b.x->'yt',
      'votes', coalesce(pr.v, 0), 'prank', pr.rk,
      'draft', (select t.id from topics t where t.opens_at > now() and coalesce(t.auto->>'status', '') = 'pending' and t.auto->>'key' = b.x->>'key' limit 1) is not null)
    order by b.ord), '[]'::jsonb)
  from b left join pr on pr.topic_id = b.x->>'tid'
$$;
grant execute on function outside_trend(int) to anon, authenticated;

-- 지금 화제 배우: 바깥에서 뜨는 작품(buzz_cards 상위 20)의 주연(출연 순서 3번째까지)
create or replace function buzz_people(lim int default 40) returns jsonb language sql stable security definer set search_path = public as $$
  with b as (select x->>'key' k, x->>'title' title, ord from jsonb_array_elements(buzz_cards(20)) with ordinality t(x, ord)),
  c as (select distinct on (p.id) p.id pid, p.name, b.title, b.ord
        from b join ip_cast ic on ic.key = b.k and ic.ord <= 2
        join people p on p.tmdb_id = ic.tmdb_person and not coalesce(p.blocked, false) and p.died is null
        order by p.id, b.ord)
  select coalesce(jsonb_agg(jsonb_build_object('pid', pid, 'name', name, 'title', title) order by ord, name), '[]'::jsonb)
  from (select * from c order by ord limit least(greatest(lim, 1), 80)) z
$$;
grant execute on function buzz_people(int) to anon, authenticated;
