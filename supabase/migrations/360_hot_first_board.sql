-- 360 (pending 351에서 번호 바꿈, 12/18 David 승인)
-- 351 화제 판 첫 방문(12/17 David): 고르자마자 결과(이 배역 후보별 득표)와 "두 배역 모두 나와 똑같이 캐스팅한 사람" 수
-- 해자 원칙: 방금 고른 배역의 결과와 인원 수만. 일별 흐름, 교차 집계 없음. 비로그인도 부름(anon)
create or replace function public.hot_peek(rid bigint)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  with t as (select v.candidate_id, sum(v.weight) s from votes v where v.role_id = rid group by 1)
  select jsonb_build_object('total', coalesce((select sum(s) from t), 0),
    'c', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'v', coalesce(t.s, 0)))
                   from candidates c left join t on t.candidate_id = c.id
                   where c.role_id = rid and coalesce(c.in_set, true)), '[]'::jsonb))
$$;
create or replace function public.hot_same(rids bigint[], cids bigint[])
returns int language sql stable security definer set search_path to 'public' as $$
  select case when coalesce(array_length(rids,1),0) between 1 and 3 and array_length(rids,1) = array_length(cids,1) then
    (select count(*)::int from (
       select v.user_id from votes v join unnest(rids, cids) as p(r, c) on v.role_id = p.r and v.candidate_id = p.c
       where v.weight > 0 and v.user_id is distinct from auth.uid()
       group by v.user_id having count(distinct v.role_id) = array_length(rids,1)) x)
  else 0 end
$$;
revoke all on function public.hot_peek(bigint) from public;
revoke all on function public.hot_same(bigint[], bigint[]) from public;
grant execute on function public.hot_peek(bigint) to anon, authenticated;
grant execute on function public.hot_same(bigint[], bigint[]) to anon, authenticated;
