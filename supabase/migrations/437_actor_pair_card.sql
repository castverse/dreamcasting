-- 437 보물지도: 탭한 배우가 앵커가 되면 방금 전 앵커와의 관계를 아래 칸에 바로 보여 줌(12/23 David A안)
-- amap_pair에 작품마다 둘 다 주요 배역(출연 순서 3번째 안)인지(l)와 함께한 기간(y0, y1)을 더함. 끄는 동안에도 둘레를 받으므로 두 함수의 하루 상한을 올림
create or replace function public.amap_pair(p_a bigint, p_b bigint) returns jsonb
language plpgsql volatile security definer set search_path to 'public' as $$
declare v jsonb; v_via jsonb;
begin
  perform api_quota_hit('amap_pair', 600, 900);
  if not (_amap_ok(p_a) and _amap_ok(p_b)) then return null; end if;
  with w as (select * from _amap_works(array[p_a, p_b])),
  s as (select x.work_id, x.o <= 2 and y.o <= 2 ld from w x join w y on y.work_id = x.work_id and y.person_id = p_b where x.person_id = p_a)
  select jsonb_build_object('n', count(*), 'lead', coalesce(bool_or(ld), false), 'y0', min(k.year), 'y1', max(k.year), 'w', coalesce(jsonb_agg(jsonb_build_object('t', k.title, 'y', k.year, 'm', k.media, 'id', k.tmdb_id, 'l', coalesce(k.ld, false)) order by k.year desc nulls last, k.id) filter (where rn <= 8), '[]')) into v
  from (select s.ld, k.*, row_number() over (order by k.year desc nulls last, k.id) rn from s join work k on k.id = s.work_id) k;
  if (v->>'n')::int = 0 then
    select jsonb_build_object('id', n.person_id, 'n', n.name) into v_via
    from (select case when a = p_a then b else a end c, s from amap_tie where p_a in (a, b)) x
    join (select case when a = p_b then b else a end c, s from amap_tie where p_b in (a, b)) y using (c) join amap_node n on n.person_id = c where _amap_ok(c)
    order by 1 / (x.s + .02) + 1 / (y.s + .02) limit 1;
    v := v || jsonb_build_object('via', v_via);
  end if;
  return v || jsonb_build_object('died', (select died from amap_node where person_id = p_b));
end $$;
do $m$ declare s text := pg_get_functiondef('public.amap_net(bigint,bigint[])'::regprocedure);
begin
  if s not like '%''amap_net'', 300, 500%' then raise exception 'amap_net 상한이 다름'; end if;
  execute replace(s, '''amap_net'', 300, 500', '''amap_net'', 600, 900');
end $m$;
