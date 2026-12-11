-- 260 취향 지도 DB 1, 2단계(#33, 12/9 David 승인). 설계: 프로젝트 문서 dreamcasting/taste-profiling-2026-12-09.md 9장
-- 속성 사전 attr_def: 속성을 더하거나 바꿔도 표 구조는 그대로(행으로 관리, Pandora 유전자 목록처럼)
-- 속성 값 entity_attr: 대상(role, actor, work, user) 하나에 속성 하나, 출처(src)마다 한 줄. 사람 검수 값이 AI 값보다 우선(entity_attr_best)
-- 변경 이력 entity_attr_log: 값이 바뀌거나 검수되거나 숨겨질 때마다 한 줄(트리거)
-- 안전장치: 새 표만 만들고 기존 표는 건드리지 않음. 스위치 app_config taste_map(꺼짐)이 켜져야 attr_put이 값을 씀(관리자 검수는 스위치와 상관없음)
-- 삭제 대신 숨김(hidden). 화면과 anon, authenticated는 표를 직접 읽지 못함(관리자와 service role 함수로만)
-- 지킬 것: 배우 속성에 외모 평가, 나이 금지. 유저 속성은 취향만(성격, 민감 정보 추론 금지)

insert into app_config(k, v) values ('taste_map', '{"on": false}'::jsonb) on conflict (k) do nothing;

create table if not exists public.attr_def (
  id serial primary key,
  entity text not null check (entity in ('role', 'actor', 'work', 'user')),
  key text not null check (key ~ '^[a-z][a-z0-9_]{1,40}$'),
  name text not null,
  kind text not null check (kind in ('scale05', 'scale11', 'enum', 'multi', 'bool')), -- 0~5, -1~1, 하나 고르기, 여러 개 고르기, 예 아니오
  grp text,
  opts jsonb, -- enum, multi의 선택지 배열 ["복수극", ...]
  ver int not null default 1,
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now(),
  unique (entity, key, ver)
);
alter table public.attr_def enable row level security;
revoke all on public.attr_def from anon, authenticated;
revoke all on sequence public.attr_def_id_seq from anon, authenticated;

create table if not exists public.entity_attr (
  entity text not null check (entity in ('role', 'actor', 'work', 'user')),
  entity_id text not null, -- role: roles.id, actor: people.id, work: topics.id 또는 work 키, user: uuid
  -- user 값은 attr_put, attr_review가 아직 받지 않음. 탈퇴 때 지우기(auth.users 연결)와 개인정보처리방침 반영(C 사업)을 먼저 정한 뒤 엶
  attr_id int not null references public.attr_def(id),
  src text not null check (src in ('llm', 'human', 'derived', 'user')),
  num double precision, -- scale05, scale11, bool(0/1)
  txt text[], -- enum(하나), multi(여러 개)
  conf real check (conf is null or (conf >= 0 and conf <= 1)),
  src_model text, -- llm이면 모델 이름 필수
  labeled_at timestamptz not null default now(),
  review text check (review in ('ok', 'wrong')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  hidden boolean not null default false,
  primary key (entity, entity_id, attr_id, src),
  check (num is not null or txt is not null),
  check (src <> 'llm' or src_model is not null)
);
create index if not exists entity_attr_attr on public.entity_attr(attr_id) where not hidden;
alter table public.entity_attr enable row level security;
revoke all on public.entity_attr from anon, authenticated;

create table if not exists public.entity_attr_log (
  id bigserial primary key,
  entity text not null, entity_id text not null, attr_id int not null, src text not null,
  op text not null, -- insert, update, review, hide
  old_num double precision, old_txt text[], new_num double precision, new_txt text[],
  review text, by_uid uuid, src_model text,
  at timestamptz not null default now()
);
create index if not exists entity_attr_log_ent on public.entity_attr_log(entity, entity_id, attr_id);
alter table public.entity_attr_log enable row level security;
revoke all on public.entity_attr_log from anon, authenticated;
revoke all on sequence public.entity_attr_log_id_seq from anon, authenticated;

create or replace function public.entity_attr_log_t() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'INSERT' then
    insert into entity_attr_log(entity, entity_id, attr_id, src, op, new_num, new_txt, review, src_model, by_uid)
      values (new.entity, new.entity_id, new.attr_id, new.src, 'insert', new.num, new.txt, new.review, new.src_model, auth.uid());
    return new;
  end if;
  if new.hidden and not old.hidden then
    insert into entity_attr_log(entity, entity_id, attr_id, src, op, old_num, old_txt, src_model, by_uid)
      values (new.entity, new.entity_id, new.attr_id, new.src, 'hide', old.num, old.txt, old.src_model, auth.uid());
  elsif old.hidden and not new.hidden then
    insert into entity_attr_log(entity, entity_id, attr_id, src, op, new_num, new_txt, src_model, by_uid)
      values (new.entity, new.entity_id, new.attr_id, new.src, 'unhide', new.num, new.txt, new.src_model, auth.uid());
  end if;
  -- 값이 바뀌면 update(검수가 함께 바뀌어도 한 줄에 review를 남김), 값은 그대로 검수만 바뀌면 review
  if new.num is distinct from old.num or new.txt is distinct from old.txt or new.src_model is distinct from old.src_model then
    insert into entity_attr_log(entity, entity_id, attr_id, src, op, old_num, old_txt, new_num, new_txt, review, src_model, by_uid)
      values (new.entity, new.entity_id, new.attr_id, new.src, 'update', old.num, old.txt, new.num, new.txt, new.review, new.src_model, coalesce(new.reviewed_by, auth.uid()));
  elsif new.review is distinct from old.review then
    insert into entity_attr_log(entity, entity_id, attr_id, src, op, old_num, old_txt, new_num, new_txt, review, src_model, by_uid)
      values (new.entity, new.entity_id, new.attr_id, new.src, 'review', old.num, old.txt, new.num, new.txt, new.review, new.src_model, coalesce(new.reviewed_by, auth.uid()));
  end if;
  return new;
end $$;
revoke execute on function public.entity_attr_log_t() from public, anon, authenticated;
drop trigger if exists entity_attr_log on public.entity_attr;
create trigger entity_attr_log after insert or update on public.entity_attr for each row execute function public.entity_attr_log_t();

-- 대상과 속성마다 쓸 값 하나: 숨김과 "틀림" 검수를 빼고, 사람 값(human) > 사람이 맞다고 검수한 값 > user > derived > llm
-- 출처마다 한 줄이라 같은 출처 안 순서는 없음. 속성 새 버전을 넣을 때는 옛 버전을 active false로 끔(한 key에 두 줄이 나오지 않게)
create or replace view public.entity_attr_best with (security_invoker = true) as
select distinct on (a.entity, a.entity_id, a.attr_id)
  a.entity, a.entity_id, a.attr_id, d.key, a.num, a.txt, a.conf, a.src, a.src_model, a.labeled_at, a.review
from public.entity_attr a join public.attr_def d on d.id = a.attr_id
where not a.hidden and coalesce(a.review, '') <> 'wrong' and d.active
order by a.entity, a.entity_id, a.attr_id,
  (a.src = 'human') desc, (a.review = 'ok') desc nulls last,
  case a.src when 'user' then 1 when 'derived' then 2 else 3 end, a.labeled_at desc;
revoke all on public.entity_attr_best from anon, authenticated;

-- 값 검사(attr_put, attr_review가 함께 씀): 대상 종류, 종류별 범위, 선택지, null 원소와 중복
create or replace function public._attr_check(d public.attr_def, p_entity text, p_num double precision, p_txt text[])
returns void language plpgsql stable set search_path to 'public' as $$
begin
  if d.id is null then raise exception 'attr 없음'; end if;
  if d.entity <> p_entity then raise exception 'entity'; end if;
  if p_entity = 'user' then raise exception 'user 속성은 아직 받지 않음'; end if;
  if d.kind = 'scale05' and (p_num is null or not (p_num >= 0 and p_num <= 5)) then raise exception 'range'; end if;
  if d.kind = 'scale11' and (p_num is null or not (p_num >= -1 and p_num <= 1)) then raise exception 'range'; end if;
  if d.kind = 'bool' and (p_num is null or p_num not in (0, 1)) then raise exception 'range'; end if;
  if d.kind in ('enum', 'multi') then
    if p_txt is null or cardinality(p_txt) = 0 or array_position(p_txt, null) is not null
      or (select count(distinct t) from unnest(p_txt) t) <> cardinality(p_txt)
      or (d.kind = 'enum' and cardinality(p_txt) <> 1)
      or (d.opts is not null and exists(select 1 from unnest(p_txt) t where not (d.opts ? t))) then raise exception 'opts'; end if;
  end if;
end $$;
revoke execute on function public._attr_check(public.attr_def, text, double precision, text[]) from public, anon, authenticated;

-- 값 쓰기(라벨링 밤 작업, 파생 계산용). service role이나 서버 안 직접 접속(postgres, cron)만, 스위치가 켜져야 씀
-- 같은 출처의 값은 덮어쓰고(이력은 로그에), 값이 바뀌면 검수 표시는 풂. 관리자가 숨기거나 틀림으로 검수한 줄은 덮어쓰지 않음(false)
create or replace function public.attr_put(p_entity text, p_id text, p_key text, p_num double precision, p_txt text[], p_src text, p_model text default null, p_conf real default null)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare d attr_def; n int;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or (auth.role() is null and session_user in ('postgres', 'supabase_admin'))) then raise exception 'forbidden'; end if;
  if not coalesce((select (c.v->>'on')::boolean from app_config c where c.k = 'taste_map'), false) then return false; end if;
  if p_src not in ('llm', 'derived') then raise exception 'src'; end if;
  select * into d from attr_def where entity = p_entity and key = p_key and active order by ver desc limit 1;
  perform _attr_check(d, p_entity, p_num, p_txt);
  insert into entity_attr(entity, entity_id, attr_id, src, num, txt, conf, src_model, labeled_at)
    values (p_entity, p_id, d.id, p_src, case when d.kind in ('enum', 'multi') then null else p_num end, case when d.kind in ('enum', 'multi') then p_txt end, p_conf, p_model, now())
  on conflict (entity, entity_id, attr_id, src) do update set num = excluded.num, txt = excluded.txt, conf = excluded.conf, src_model = excluded.src_model, labeled_at = now(),
    review = case when entity_attr.num is not distinct from excluded.num and entity_attr.txt is not distinct from excluded.txt then entity_attr.review end,
    reviewed_by = case when entity_attr.num is not distinct from excluded.num and entity_attr.txt is not distinct from excluded.txt then entity_attr.reviewed_by end,
    reviewed_at = case when entity_attr.num is not distinct from excluded.num and entity_attr.txt is not distinct from excluded.txt then entity_attr.reviewed_at end
    where not entity_attr.hidden and entity_attr.review is distinct from 'wrong';
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke execute on function public.attr_put(text, text, text, double precision, text[], text, text, real) from public, anon, authenticated;

-- 관리자 검수(4단계 화면에서 씀): 맞다(ok), 틀리다(wrong, 고칠 값이 있으면 human 값으로 저장), 숨김(hide), 숨김 풀기(unhide)
-- 대상 줄이 없으면 false(고칠 값이 있는 wrong은 human 줄만 만들고 true)
create or replace function public.attr_review(p_entity text, p_id text, p_attr int, p_src text, p_verdict text, p_num double precision default null, p_txt text[] default null)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare me uuid := admin_check(); d attr_def; hit boolean;
begin
  if p_verdict not in ('ok', 'wrong', 'hide', 'unhide') then raise exception 'verdict'; end if;
  if p_verdict in ('hide', 'unhide') then
    update entity_attr set hidden = (p_verdict = 'hide') where entity = p_entity and entity_id = p_id and attr_id = p_attr and src = p_src;
    return found;
  end if;
  update entity_attr set review = p_verdict, reviewed_by = me, reviewed_at = now() where entity = p_entity and entity_id = p_id and attr_id = p_attr and src = p_src;
  hit := found;
  if p_verdict = 'wrong' and (p_num is not null or p_txt is not null) then
    select * into d from attr_def where id = p_attr;
    perform _attr_check(d, p_entity, p_num, p_txt);
    insert into entity_attr(entity, entity_id, attr_id, src, num, txt, conf, labeled_at, review, reviewed_by, reviewed_at)
      values (p_entity, p_id, p_attr, 'human', case when d.kind in ('enum', 'multi') then null else p_num end, case when d.kind in ('enum', 'multi') then p_txt end, 1, now(), 'ok', me, now())
    on conflict (entity, entity_id, attr_id, src) do update set num = excluded.num, txt = excluded.txt, labeled_at = now(), review = 'ok', reviewed_by = me, reviewed_at = now(), hidden = false;
    return true;
  end if;
  return hit;
end $$;
revoke execute on function public.attr_review(text, text, int, text, text, double precision, text[]) from public, anon;
grant execute on function public.attr_review(text, text, int, text, text, double precision, text[]) to authenticated;

-- 1차 속성 사전(3단계 라벨링 전에 목록만 등록. 값은 아직 없음)
insert into public.attr_def(entity, key, name, kind, grp, opts, note) values
  ('role', 'ax_wc', '따뜻함과 차가움', 'scale11', '16유형 축', null, '-1 따뜻함(W), 1 차가움(C). 16유형 코드 대신 축 점수'),
  ('role', 'ax_ld', '밝음과 그늘', 'scale11', '16유형 축', null, '-1 밝음(L), 1 그늘(D)'),
  ('role', 'ax_mp', '머리와 몸', 'scale11', '16유형 축', null, '-1 머리(M), 1 몸(P)'),
  ('role', 'ax_ga', '지킨다와 쥔다', 'scale11', '16유형 축', null, '-1 지킨다(G), 1 쥔다(A)'),
  ('role', 'tags', '배역 결 태그', 'multi', '배역 태그', null, '배역 태그 36종과 연결(선택지는 3단계에서 채움)'),
  ('work', 'arc', '핵심 서사 유형', 'multi', '서사', '["복수극","성장","금지된 사랑","성공기","추적 미스터리","가족","생존","권력 다툼","버디"]'::jsonb, '여러 개 고를 수 있음'),
  ('work', 'tone_dark', '어두움', 'scale05', '톤', null, null),
  ('work', 'tone_humor', '유머', 'scale05', '톤', null, null),
  ('work', 'tone_romance', '로맨스 강도', 'scale05', '톤', null, null),
  ('work', 'tone_violence', '폭력성', 'scale05', '톤', null, null),
  ('work', 'tone_pace', '속도감', 'scale05', '톤', null, null),
  ('work', 'tone_closure', '결말 완결성', 'scale05', '톤', null, null),
  ('work', 'world', '세계관', 'enum', '세계관', '["현대","사극","판타지","SF"]'::jsonb, null),
  ('actor', 'ax_wc', '맡아 온 배역 따뜻함과 차가움', 'scale11', '결 점수', null, '필모 배역 유형 분포에서 계산(derived)'),
  ('actor', 'ax_ld', '맡아 온 배역 밝음과 그늘', 'scale11', '결 점수', null, null),
  ('actor', 'ax_mp', '맡아 온 배역 머리와 몸', 'scale11', '결 점수', null, null),
  ('actor', 'ax_ga', '맡아 온 배역 지킨다와 쥔다', 'scale11', '결 점수', null, null),
  ('actor', 'range', '연기 폭(배역 유형 다양성)', 'scale05', '연기 폭', null, null),
  ('actor', 'genres', '주력 장르', 'multi', '장르', null, null),
  ('actor', 'career', '경력 단계', 'enum', '경력', '["신인","라이징","중견","베테랑"]'::jsonb, '첫 출연 연도 기준. 나이는 쓰지 않음'),
  ('actor', 'mood', '분위기 태그', 'multi', '분위기', null, '외모 평가 말은 쓰지 않음')
on conflict (entity, key, ver) do nothing;
