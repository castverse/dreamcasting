-- 다시 온 게스트에게 투표 결과 알리기 (12/23 David 승인)
-- 기기에 남은 픽(배역, 후보, 고른 시각)을 받아, 고른 뒤 처음 마감된 회차의 결과와 공식 발표만 돌려줌. 저장하지 않음
-- 데이터 등급 T2: 내가 고른 배역만, 1위 이름과 내 픽을 고른 사람 수만(전체 득표 목록과 흐름은 주지 않음). 한 번에 40개까지
create or replace function public.guest_results(p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare out jsonb;
begin
  perform api_quota_hit('guest_results', 60, 240);
  if p is null or jsonb_typeof(p) <> 'array' then return '[]'::jsonb; end if;
  with q as (
    select distinct on (rid) * from (
      select (x->>'r')::bigint rid, (x->>'c')::bigint cid, (x->>'p')::bigint pid, to_timestamp((x->>'at')::numeric / 1000) at
        from (select x from jsonb_array_elements(p) x where jsonb_typeof(x) = 'object' and x->>'r' ~ '^\d{1,15}$'
          and coalesce(x->>'c', '0') ~ '^-?\d{1,15}$' and coalesce(x->>'p', '0') ~ '^\d{1,15}$' and x->>'at' ~ '^\d{12,14}$' limit 40) y) z
    order by rid, at desc),
  a as (
    select q.rid, q.at, r.topic_id tid, r.ch, t.title, t.season cur, c.id cid, c.name nm
      from q join roles r on r.id = q.rid join topics t on t.id = r.topic_id
      join lateral (select id, name from candidates k where k.role_id = q.rid and (k.id = q.cid or (coalesce(q.cid, 0) <= 0 and q.pid is not null and k.person_id = q.pid)) order by (k.id = q.cid) desc, k.id limit 1) c on true),
  rd as (
    select a.*, rr.season, rr.closed_at, x.r->'top'->0->>'name' win, (x.r->'top'->0->>'v')::numeric topv,
        (select (e->>'v')::numeric from jsonb_array_elements(x.r->'top') e where (e->>'id')::bigint = a.cid) minev
      from a join lateral (select * from round_results s where s.topic_id = a.tid and s.closed_at > a.at order by s.closed_at limit 1) rr on true
      join lateral (select e r from jsonb_array_elements(rr.result->'roles') e where (e->>'role_id')::bigint = a.rid limit 1) x on true
     where jsonb_array_length(x.r->'top') > 0),
  o as (
    select 'round' k, rid, tid, title, ch, nm, season, closed_at at, win, coalesce(minev = topv, false) hit,
      (select count(*) from votes_archive v where v.role_id = rd.rid and v.candidate_id = rd.cid and v.season = rd.season)
      + case when rd.cur = rd.season then (select count(*) from votes v where v.role_id = rd.rid and v.candidate_id = rd.cid) else 0 end n
      from rd where not exists (select 1 from cast_reveal cr where cr.role_id = rd.rid and cr.ann_at > rd.at)
    union all
    select 'cast', a.rid, a.tid, a.title, a.ch, a.nm, 0, cr.ann_at, cr.name, cs_norm(cr.name) = cs_norm(a.nm), 0
      from a join cast_reveal cr on cr.role_id = a.rid and cr.ann_at > a.at)
  select coalesce(jsonb_agg(jsonb_build_object('k', k, 'rid', rid, 'tid', tid, 'title', title, 'ch', ch, 'nm', nm, 's', season, 'at', at, 'win', win, 'hit', hit, 'n', n) order by hit desc, at desc), '[]')
    into out from o;
  return out;
end $function$;
revoke execute on function public.guest_results(jsonb) from public;
grant execute on function public.guest_results(jsonb) to anon, authenticated;
