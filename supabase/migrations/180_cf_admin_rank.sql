-- 12/6: 상상 CF "이 배우, 어떤 광고 모델이 어울릴까?" 투표를 광고 제품별 배우 순위로 모음(관리자 전용, 광고 상품 근거 데이터)
-- 점수 = 배우 페이지에서 그 광고를 고른 수(cf_vote, tg p:<people.id>) + 광고 모델 1:1 대결 승리 수(cf_duel_vote). 패배 수와 팬 카피 수도 함께
create or replace function public.cf_admin_rank(days integer default 0)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare since timestamptz := case when coalesce(days,0) > 0 then now() - make_interval(days => days) else '-infinity'::timestamptz end;
begin
  perform op_check();
  return coalesce((
    with v as (
      select cat_id, substring(tg from 3)::bigint pid, count(*) votes, 0::bigint dw, 0::bigint dl, 0::bigint cp
        from cf_vote where tg ~ '^p:[0-9]+$' and at >= since group by 1, 2
      union all select cat_id, pick, 0, count(*), 0, 0 from cf_duel_vote where pick is not null and at >= since group by 1, 2
      union all select cat_id, case when pick = pa then pb else pa end, 0, 0, count(*), 0 from cf_duel_vote where pick is not null and at >= since group by 1, 2
      union all select cat_id, substring(tg from 3)::bigint, 0, 0, 0, count(*) from cf_copy where tg ~ '^p:[0-9]+$' and not coalesce(hidden, false) and created_at >= since group by 1, 2
    ), s as (
      select cat_id, pid, sum(votes) votes, sum(dw) dw, sum(dl) dl, sum(cp) cp, sum(votes) + sum(dw) score from v group by 1, 2
    ), r as (
      select s.*, p.name, row_number() over (partition by s.cat_id order by s.score desc, s.dw desc, s.cp desc) rk from s join people p on p.id = s.pid
    )
    select jsonb_agg(jsonb_build_object('cat', c.id, 'label', c.label, 'grp', c.grp, 'total', t.total, 'rows', t.rows) order by t.total desc)
    from cf_cat c join (
      select cat_id, sum(score) total, jsonb_agg(jsonb_build_object('pid', pid, 'name', name, 'votes', votes, 'dw', dw, 'dl', dl, 'cp', cp, 'score', score, 'rk', rk) order by rk) filter (where rk <= 20) rows
      from r group by cat_id) t on t.cat_id = c.id
  ), '[]'::jsonb);
end $function$;
