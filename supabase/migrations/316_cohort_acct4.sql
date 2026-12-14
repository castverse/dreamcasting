-- 316 코호트 계정 종류 네 가지(12/13 David): 게스트, 게스트 + AI 연결, 회원, 회원 + AI 연결
create or replace function public.admin_cohort(p_days integer DEFAULT 30, p_grain text DEFAULT 'week'::text, p_entry text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare res jsonb;
begin
  perform admin_check();
  with ev as (
    select e.sid, e.user_id, e.kind, e.meta, e.created_at,
           (e.created_at at time zone 'Asia/Seoul')::date d
    from ux_events e
    where e.created_at > now() - make_interval(days => greatest(1, least(p_days, 120)) + 8)
      and e.sid !~ '^qa_'
      and (e.user_id is null or not exists (select 1 from profiles p where p.id = e.user_id and p.test_tag = 'qa'))),
  s as (
    select sid, min(created_at) t0, min(d) d0, count(*) nev,
      max(user_id::text) uid,
      (array_agg(meta order by created_at) filter (where kind = 'app_open'))[1] om,
      count(*) filter (where kind in ('deck_view','card_view','vs_view','duel_start')) core,
      count(*) filter (where kind in ('vote_done','guest_vote','duel_pick','vs_pick','cf_duel_vote','cf_vote')) acts,
      count(*) filter (where kind in ('duel_pick','vs_pick','cf_duel_vote')) vs,
      count(*) filter (where kind = 'pm_bet') bet,
      count(*) filter (where kind in ('fl_add','league_view')) lg,
      count(*) filter (where kind like 'agent_%') ag,
      count(*) filter (where kind = 'onb_open') onb,
      count(distinct d) days,
      max(d) dl
    from ev group by sid),
  c0 as (
    select s.*, case when p_grain = 'day' then s.d0 else date_trunc('week', s.d0)::date end coh,
      coalesce(s.om->>'src', 'direct') src,
      exists (select 1 from agents a where a.owner::text = s.uid and a.provider <> 'house') ext_ag,
      (select coalesce(u.is_anonymous, false) or coalesce(p.member_kind, '') = 'agent' or coalesce(p.test_tag, '') = 'anon'
         from auth.users u left join profiles p on p.id = u.id where u.id::text = s.uid) anon
    from s where s.t0 > now() - make_interval(days => greatest(1, least(p_days, 120)))),
  c as (
    select c0.*, case when uid is null then 'guest'
      when anon then case when ext_ag then 'guest_ai' else 'guest_acct' end
      else case when ext_ag then 'member_ai' else 'member' end end acct
    from c0)
  select jsonb_build_object(
    'steps', jsonb_build_array('방문','첫 화면 안내','콘텐츠 봄','첫 행동','행동 3회','VS 고름','행동 10회','촉 걸기','리그 영입','로그인','AI 연결','다음 날 재방문','7일 뒤 재방문'),
    'rows', coalesce((select jsonb_agg(r order by r->>'coh' desc) from (
      select jsonb_build_object('coh', coh, 'n', count(*), 'bounce', count(*) filter (where nev <= 1),
        'v', jsonb_build_array(count(*), count(*) filter (where onb > 0), count(*) filter (where core > 0), count(*) filter (where acts >= 1),
          count(*) filter (where acts >= 3), count(*) filter (where vs > 0), count(*) filter (where acts >= 10), count(*) filter (where bet > 0),
          count(*) filter (where lg > 0), count(*) filter (where uid is not null), count(*) filter (where ag > 0 or ext_ag),
          count(*) filter (where dl > d0), count(*) filter (where dl >= d0 + 7))) r
      from c where p_entry is null or src = p_entry group by coh) z), '[]'::jsonb),
    'entries', coalesce((select jsonb_agg(jsonb_build_object('src', src, 'n', n, 'act', a, 'ret', rt) order by n desc) from (
      select src, count(*) n, count(*) filter (where acts >= 1) a, count(*) filter (where dl > d0) rt from c group by src) e), '[]'::jsonb),
    'accts', coalesce((select jsonb_agg(jsonb_build_object('acct', acct, 'n', n, 'act10', a, 'ret', rt) order by n desc) from (
      select acct, count(*) n, count(*) filter (where acts >= 10) a, count(*) filter (where dl > d0) rt from c group by acct) e), '[]'::jsonb),
    'note', '방문 기기(sid) 기준. 같은 사람이 여러 기기면 여러 번 셉니다. 이벤트 1개뿐인 방문은 bounce. 계정 종류: 게스트, 게스트 + AI 연결, 회원, 회원 + AI 연결') into res;
  return res;
end $function$;
