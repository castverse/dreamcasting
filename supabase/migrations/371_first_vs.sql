-- 371 첫 세션 쉬어 가기 VS: 아직 덜 본 축(p_ax, 0~3 배역 결, 4 원작 거리, 5 인지도)에서 두 후보 차이가 가장 큰 대결 쌍의 판 id.
-- 화면은 이 판을 VS 한판 우선(prefer)으로 넘김. 미리 계산한 대결 쌍(vs_pair_pool) 중 무작위 50쌍만 봄
create or replace function public.first_vs(p_ax int default 5)
returns text language sql stable security definer set search_path = public as $$
  with s as (
    select p.tid, p.lo, p.hi from vs_pair_pool p where p.both_in order by random() limit 50),
  d as (
    select s.tid, abs(coalesce((public._cand_ax(s.lo)->'v'->>greatest(0,least(coalesce(p_ax,5),5)))::real, 0)
                  - coalesce((public._cand_ax(s.hi)->'v'->>greatest(0,least(coalesce(p_ax,5),5)))::real, 0)) g
    from s)
  select tid from d order by g desc, random() limit 1
$$;
grant execute on function public.first_vs(int) to anon, authenticated;
