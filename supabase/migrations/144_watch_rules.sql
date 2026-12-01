-- 144 바깥 화제 수집 규칙(12/1 David 피드백 반영). 규칙 설명은 docs/watch-rules.md
-- 1) 유튜브 링크가 구간(t=초)을 유지하도록 sns_url 수정: 여러 작품을 다룬 영상은 그 작품 구간으로 바로 연결
do $$ declare d text := pg_get_functiondef('public.sns_url'::regproc); begin
  if position('[?&]t=' in d) > 0 then return; end if;
  d := replace(d, $r$return jsonb_build_object('site', site, 'url', 'https://www.youtube.com/watch?v=' || m[1]);$r$,
    $r$return jsonb_build_object('site', site, 'url', 'https://www.youtube.com/watch?v=' || m[1] || coalesce('&t=' || (regexp_match(u, '[?&]t=([0-9]{1,6})s?'))[1] || 's', ''));$r$);
  if position('[?&]t=' in d) = 0 then raise exception 'sns_url anchor missing'; end if;
  execute d; end $$;

-- 2) 후보에 분류와 걸러진 이유
alter table public.ext_cand add column if not exists kind text not null default '';
alter table public.ext_cand add column if not exists why text not null default '';

-- 3) David 판정 기록(규칙 회귀 점검용): 새 규칙을 바꿀 때 이 판정과 어긋나지 않는지 확인
create table if not exists public.watch_label (
  vid text primary key, verdict text not null check (verdict in ('ok','no','split')), reason text not null default '', note text not null default '',
  created_at timestamptz not null default now());
alter table public.watch_label enable row level security;
insert into public.watch_label(vid, verdict, reason, note) values
 ('jhs1X0w72Ws','no','graphics_patch','실사화 패치는 그래픽 향상이지 실사가 아님'),('UooU9Uoa-SQ','no','graphics_patch','같은 이유'),
 ('RkMCcWT2lx8','split','roundup','여러 작품: 작품별 구간 링크로'),('ZvPPuec2m-I','split','roundup','여러 작품'),('OYLFBxyOM1k','split','roundup','여러 작품'),
 ('Okft9iZHqYw','no','ai_no_actor','실사 AI지만 실제 배우 얼굴 아님'),('WlQrj6901CI','ok','actor_edit','실제 배우 연기로 GTA 느낌, 화제성'),
 ('3Qh6Mbb1mXs','no','talking_head','유튜버 설명 분량이 많음'),('-S06E3sNrLc','no','wrong_topic','스타워즈 실제 출연 영상, GTA 아님'),
 ('itTujFzYeZE','no','gameplay','게임 플레이, 배우 얼굴 없음'),('zLOnSMnqhPg','no','char_creation','게임 캐릭터 꾸미기'),('rpTJfn0t2cQ','no','irrelevant','GTA 캐릭터도 실제 배우도 아님'),
 ('KwDpirBoUJw','no','gameplay','결국 게임 플레이'),('c49KHyDtLBw','no','ai_no_actor','배우 출연 없는 실사화'),('27gFdA3rVMI','no','actor_off_topic','GTA와 관련 없음'),
 ('BJ4n0nbsbdY','no','actor_off_topic','GTA와 관련 없음'),('_pKypHKHSww','no','no_actor','유명 배우 출연 없음'),('viGwWPhzI2g','ok','rumor','캐스팅, 실사 촬영 루머'),
 ('cb3jzjaQrQw','ok','rumor','같은 내용'),('euQwKS8fJX4','ok','fan_cast','게임 주인공을 실제 배우와 매칭'),('cqM1XCZEqpc','ok','fan_cast','같은 이유'),
 ('3G9rd5MfB5Q','ok','actor_edit','주인공과 닮은 배우 연기 모음'),('x_mk18xST70','ok','synchro','원작과 실사 비교, 싱크로 품평'),('_WnN7lefqYk','no','ambiguous','애매'),
 ('PyoddX5DiNs','no','low_quality','화질 나쁘고 연관성 이해 어려움')
on conflict (vid) do update set verdict = excluded.verdict, reason = excluded.reason, note = excluded.note;

-- 4) 수집 함수가 쓰는 목록: 열린 판 전체(작품별 구간 매칭), 배우 이름(실제 배우 판별)
create or replace function public.watch_topics() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'wt', coalesce(nullif(work->>'title', ''), title))), '[]'::jsonb)
  from topics where opens_at <= now() and closed_at is null
$$;
revoke execute on function public.watch_topics() from public, anon, authenticated;
create or replace function public.watch_names() returns jsonb language sql stable security definer set search_path to 'public' as $$
  with p as (select name, name_en, aliases from people where acted and died is null and not coalesce(blocked, false)
             and (pop >= 1.5 or exists (select 1 from candidates c where c.person_id = people.id)))
  select jsonb_build_object(
    'ko', (select jsonb_agg(distinct regexp_replace(name, '\s*\(.*\)$', '')) from p where name ~ '^[가-힣 ]{2,12}$'),
    'en', (select jsonb_agg(distinct lower(x)) from (select name_en x from p union all select a from p, jsonb_array_elements_text(coalesce(to_jsonb(aliases), '[]'::jsonb)) a) q
           where x ~ '^[A-Za-z][A-Za-z.''-]+( [A-Za-z][A-Za-z.''-]+){1,2}$'))
$$;
revoke execute on function public.watch_names() from public, anon, authenticated;

-- 5) 규칙으로 다시 판정한 결과 적용(서비스 키 전용): 걸러진 것은 거절(이유 기록), 통과한 것은 분류와 판 갱신
create or replace function public.watch_apply(rows jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; n_rej int := 0; n_up int := 0;
begin
  for r in select * from jsonb_array_elements(coalesce(rows, '[]'::jsonb)) loop
    if r->>'keep' = 'false' then
      update ext_cand set status = 'rejected', why = left(coalesce(r->>'why', ''), 120), decided_at = now() where id = (r->>'id')::bigint and status = 'pending';
      if found then n_rej := n_rej + 1; end if;
    else
      update ext_cand set kind = coalesce(r->>'kind', kind), topic_id = coalesce(nullif(r->>'tid', ''), topic_id), why = '' where id = (r->>'id')::bigint and status = 'pending';
      if found then n_up := n_up + 1; end if;
    end if;
  end loop;
  return jsonb_build_object('rejected', n_rej, 'kept', n_up, 'pending', (select count(*) from ext_cand where status = 'pending'));
end $$;
revoke execute on function public.watch_apply(jsonb) from public, anon, authenticated;

-- 6) watch_put이 분류(kind)를 함께 저장
do $$ declare d text := pg_get_functiondef('public.watch_put(jsonb, text[])'::regprocedure); begin
  if position('r->>''kind''' in d) > 0 then return; end if;
  d := replace(d, 'insert into ext_cand(url, site, title, author, thumb, published_at, views, likes, score, topic_id, q, src, ai_guess)',
                  'insert into ext_cand(url, site, title, author, thumb, published_at, views, likes, score, topic_id, q, src, ai_guess, kind)');
  d := replace(d, 'coalesce(r->>''src'', ''''), coalesce((r->>''ai'')::boolean, false))', 'coalesce(r->>''src'', ''''), coalesce((r->>''ai'')::boolean, false), coalesce(r->>''kind'', ''''))');
  if position('r->>''kind''' in d) = 0 then raise exception 'watch_put anchor missing'; end if;
  execute d; end $$;

-- 7) 검수 화면에 분류 표시
do $$ declare d text := pg_get_functiondef('public.ext_admin(text, integer)'::regprocedure); begin
  if position('''kind'', c.kind' in d) > 0 then return; end if;
  d := replace(d, '''status'', c.status,', '''status'', c.status, ''kind'', c.kind, ''why'', c.why,');
  if position('''kind'', c.kind' in d) = 0 then raise exception 'ext_admin anchor missing'; end if;
  execute d; end $$;
