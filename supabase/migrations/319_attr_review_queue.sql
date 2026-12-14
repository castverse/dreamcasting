-- 319 취향 지도 4단계(#33, 12/9 David 승인): 라벨 검수 화면용 읽기 함수 2개
-- 등급 B(새 함수만. 표, 열, 확장, 기존 함수는 건드리지 않음). 검수 쓰기는 260의 attr_review를 그대로 씀
-- attr_review_queue(p_n): 관리자 검수 대기열. 아직 검수 안 한 AI(llm)와 계산(derived) 값 중 하루 단위로 섞은 순서의 앞 p_n개(기본 20, 최대 50)
--   같은 날에는 같은 순서(md5(키 + 한국 날짜))라 새로 고쳐도 목록이 흔들리지 않음
-- attr_topic_chips(p_tids): 판 승인 화면 칩(판 id 배열을 한 번에, 최대 100개, 결과의 tid로 묶음). 그 판의 작품(work: 판 id), 배역(role), 후보 배우(actor, in_set)에 붙은 쓸 값(entity_attr_best)
-- 둘 다 관리자만(admin_check). user 대상 값은 받지 않으므로 나오지 않음
-- work 대상의 entity_id는 판 id(topics.id)로 찾음. 3단계 라벨링은 work를 판 id로 씀

create or replace function public._attr_label(p_entity text, p_id text)
returns text language sql stable security definer set search_path to 'public' as $$
  select case p_entity
    when 'role' then (select r.ch || coalesce(' (' || t.title || ')', '') from roles r left join topics t on t.id = r.topic_id where r.id = case when p_id ~ '^[0-9]{1,18}$' then p_id::bigint end)
    when 'actor' then (select p.name from people p where p.id = case when p_id ~ '^[0-9]{1,18}$' then p_id::bigint end)
    when 'work' then (select t.title from topics t where t.id = p_id)
  end
$$;
revoke execute on function public._attr_label(text, text) from public, anon, authenticated;

create or replace function public.attr_review_queue(p_n int default 20)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare d text := to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD'); n int := greatest(1, least(coalesce(p_n, 20), 50));
begin
  perform admin_check();
  return jsonb_build_object(
    'pending', (select count(*) from entity_attr a join attr_def f on f.id = a.attr_id
                 where not a.hidden and a.review is null and a.src in ('llm', 'derived') and f.active and a.entity <> 'user'
                   and not exists(select 1 from entity_attr h where h.entity = a.entity and h.entity_id = a.entity_id and h.attr_id = a.attr_id and h.src = 'human' and not h.hidden)),
    'today', (select count(*) from entity_attr_log l where l.op = 'review'
               and l.at >= (date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')),
    'rows', coalesce((select jsonb_agg(x order by x->>'o') from (
      select jsonb_build_object(
        'o', md5(a.entity || ':' || a.entity_id || ':' || a.attr_id || ':' || a.src || ':' || d),
        'entity', a.entity, 'id', a.entity_id, 'label', _attr_label(a.entity, a.entity_id),
        'attr', a.attr_id, 'key', f.key, 'name', f.name, 'kind', f.kind, 'grp', f.grp, 'opts', f.opts,
        'src', a.src, 'model', a.src_model, 'num', a.num, 'txt', to_jsonb(a.txt), 'conf', a.conf, 'at', a.labeled_at) x
      from entity_attr a join attr_def f on f.id = a.attr_id
      where not a.hidden and a.review is null and a.src in ('llm', 'derived') and f.active and a.entity <> 'user'
                   and not exists(select 1 from entity_attr h where h.entity = a.entity and h.entity_id = a.entity_id and h.attr_id = a.attr_id and h.src = 'human' and not h.hidden)
      order by md5(a.entity || ':' || a.entity_id || ':' || a.attr_id || ':' || a.src || ':' || d)
      limit n) q), '[]'::jsonb));
end $$;
revoke execute on function public.attr_review_queue(int) from public, anon;
grant execute on function public.attr_review_queue(int) to authenticated;

create or replace function public.attr_topic_chips(p_tids text[])
returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  perform admin_check();
  if p_tids is null or cardinality(p_tids) = 0 then return '[]'::jsonb; end if;
  if cardinality(p_tids) > 100 then raise exception 'too many'; end if;
  -- entity_attr_best 뷰와 join하면 DISTINCT ON 때문에 전체를 정렬하므로, 대상 키로 먼저 거른 뒤 같은 규칙으로 하나를 고름
  return coalesce((
    with k as (
      select t.tid, 'work'::text entity, t.tid entity_id from unnest(p_tids) t(tid)
      union
      select r.topic_id, 'role', r.id::text from roles r where r.topic_id = any(p_tids)
      union
      select r.topic_id, 'actor', c.person_id::text from candidates c join roles r on r.id = c.role_id
       where r.topic_id = any(p_tids) and c.in_set and c.person_id is not null
    ), b as (
      select distinct on (a.entity, a.entity_id, a.attr_id)
        a.entity, a.entity_id, a.attr_id, d.key, a.num, a.txt, a.conf, a.src, a.src_model, a.review
      from entity_attr a join attr_def d on d.id = a.attr_id
      where (a.entity, a.entity_id) in (select k.entity, k.entity_id from k)
        and not a.hidden and coalesce(a.review, '') <> 'wrong' and d.active
      order by a.entity, a.entity_id, a.attr_id,
        (a.src = 'human') desc, (a.review = 'ok') desc nulls last,
        case a.src when 'user' then 1 when 'derived' then 2 else 3 end, a.labeled_at desc
    )
    select jsonb_agg(jsonb_build_object(
      'tid', k.tid, 'entity', b.entity, 'id', b.entity_id, 'label', _attr_label(b.entity, b.entity_id),
      'attr', b.attr_id, 'key', b.key, 'name', f.name, 'kind', f.kind, 'grp', f.grp, 'opts', f.opts,
      'src', b.src, 'model', b.src_model, 'num', b.num, 'txt', to_jsonb(b.txt), 'conf', b.conf, 'review', b.review)
      order by k.tid, case b.entity when 'work' then 0 when 'role' then 1 else 2 end, b.entity_id, f.grp, f.id)
    from k join b on b.entity = k.entity and b.entity_id = k.entity_id
    join attr_def f on f.id = b.attr_id), '[]'::jsonb);
end $$;
revoke execute on function public.attr_topic_chips(text[]) from public, anon;
grant execute on function public.attr_topic_chips(text[]) to authenticated;
