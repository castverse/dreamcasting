-- 367: 게스트 VS 선택을 방문 번호(sid)로 저장(12/18 David: 데이터 가치 우선, 유저 경험을 해치지 않는 한)
-- 화면은 이미 게스트도 VS를 고를 수 있고(live_entry.js VS_GUEST=true) vs_log_add를 부르지만, 서버가 '로그인하고 투표해 주세요'로 거절해 버려지고 있었음
-- 규칙: 게스트 줄은 user_id 없이 sid만. 화면의 득표, n/wl, 촉 정산은 모두 user_id is not null만 세므로 지금 숫자는 바뀌지 않음
--       같은 기기 같은 대결은 한 번(vs_log_once), 하루 상한(기기 기준 600, IP 기준 1,500, api_quota_hit)
--       QA 방문 번호(qa_)와 봇 의심 기기(ux_device.test_tag)는 데이터 상품에서 뺌
-- 데이터 상품: mart.vs_guest_pref(주 x 배역 x 이긴 후보, 고른 수와 기기 수), 회원 표와 따로 둠

create or replace function public.vs_log_add(k text, tid text, rid bigint, w bigint, l bigint, bad boolean, ms integer, s text, pk text, m jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare u uuid := auth.uid(); n int; wk text := coalesce(m->>'w', w::text); g_sid text := nullif(left(btrim(coalesce(s, '')), 64), '');
begin
  if u is not null and not exists (select 1 from profiles where id = u) then u := null; end if;
  if u is null then
    if g_sid is null or length(g_sid) < 8 then raise exception '로그인하고 투표해 주세요'; end if;
    perform api_quota_hit('vs_guest', 600, 1500);
  end if;
  if k not in ('role','chem','orig','legacy') or pk is null or length(pk) > 200 then raise exception '대결 정보가 올바르지 않아요'; end if;
  if k = 'role' and not bad and (select count(*) from candidates where role_id = rid and id in (w, l)) <> 2 then raise exception '후보가 없어요'; end if;
  insert into vs_log(user_id, sid, kind, topic_id, role_id, win, lose, bad, ms, pkey, meta)
  values (u, case when u is null then g_sid end, k, tid, rid, case when bad then null else w end, case when bad then null else l end,
          coalesce(bad, false), least(greatest(ms, 0), 600000), pk, coalesce(m, '{}'::jsonb) || jsonb_build_object('w', case when bad then null else wk end))
  on conflict do nothing;
  get diagnostics n = row_count;
  return jsonb_build_object('ins', n > 0,
    'same', (select count(*) from vs_log v where v.user_id is not null and v.pkey = pk and not v.bad and v.meta->>'w' = wk),
    'tot', (select count(*) from vs_log v where v.user_id is not null and v.pkey = pk and not v.bad),
    'bad', (select count(*) from vs_log v where v.user_id is not null and v.pkey = pk and v.bad));
end $function$;

create or replace view mart.vs_guest_pref as
select date_trunc('week', v.at)::date wk, v.role_id, v.topic_id, v.win cand_id, c.name, c.person_id,
  count(*) picks, count(distinct v.sid) devices,
  round(avg(v.ms))::int avg_ms
from public.vs_log v
join public.candidates c on c.id = v.win
where v.user_id is null and v.kind = 'role' and not v.bad and v.win is not null
  and v.test_tag is null and v.sid not like 'qa\_%'
  and not exists (select 1 from public.ux_device d where d.sid = v.sid and d.test_tag is not null)
group by 1, 2, 3, 4, 5, 6;
revoke all on mart.vs_guest_pref from anon, authenticated;

insert into mart.catalog(name, title, grain, measures, k_col, note)
select 'vs_guest_pref', '게스트 VS 선택(로그인 전)', '주 x 배역 x 이긴 후보', '고른 수, 기기 수, 평균 고른 시간(ms)', 'devices',
  '회원 표(role_pref_daily 등)와 따로. 가벼운 첫 방문자의 1:1 선택이라 일반 시청자 신호로 씀. QA와 봇 의심 기기 제외'
where not exists (select 1 from mart.catalog where name = 'vs_guest_pref');
