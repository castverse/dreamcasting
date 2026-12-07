-- 12/6: 배우 페이지 "시트 언급" 숫자를 누르면 그 배우를 넣은 캐스팅 시트가 있는 판 목록(판별 시트 수)
create or replace function public.person_sheet_topics(pid bigint)
returns jsonb language sql stable security definer set search_path = public as $$
  with nm as (select name from people where id = pid union select unnest(aliases) from people where id = pid),
  hit as (
    select distinct s.id, s.topic_id from sheets s, jsonb_each(s.picks) e
    where (e.value ? 'c' and (e.value->>'c')::bigint in (select id from candidates where person_id = pid))
       or (e.value ? 'n' and e.value->>'n' in (select name from nm))
  )
  select coalesce(jsonb_agg(jsonb_build_object('topic_id', t.id, 'title', t.title, 'n', x.n) order by x.n desc, t.title), '[]'::jsonb)
  from (select topic_id, count(*)::int n from hit group by topic_id) x join topics t on t.id = x.topic_id
$$;
grant execute on function public.person_sheet_topics(bigint) to anon, authenticated;
